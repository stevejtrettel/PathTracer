// Renders scenes in headless Chrome and compares them with references saved
// on the same machine. Save the references before a change and compare after
// it. Git ignores render-tests/baselines/ and render-tests/diff/.
//
//   node scripts/render-diff.mjs                     compare scenes with local references
//   node scripts/render-diff.mjs glassball gem       compare only these
//   node scripts/render-diff.mjs --thumbnails [...]  render gallery previews, kept apart from the references
//   node scripts/render-diff.mjs --bake [...]        write the references from the current code
//   node scripts/render-diff.mjs --smoke [...]       check only that every scene runs, with no comparison (CI)
//   node scripts/render-diff.mjs --denoise           manual filter, guides and checkpoint tests (WebGPU)
//   node scripts/render-diff.mjs --geometry          sample generated geometry in WebGL
//   node scripts/render-diff.mjs --transport-audit   print diagnostic ray measurements
//   node scripts/render-diff.mjs --energy [...]      the white-sky energy test (render-tests/energy/)
//   options: --frames N   samples per pixel (default 32, 2 with --smoke, 64 with --energy)
//            --size WxH   (default 160x120, 128x128 with --energy)
//            --software   render with SwiftShader, Chrome's CPU renderer, as on
//                         a CI machine with no GPU
//
// Each scene gets a verdict:
//   identical   the same bytes as the reference
//   rounding    under 2% of pixels differ and the brightness is unchanged:
//               float rounding moved and nothing else did
//   CHANGED     the render differs. The brightness and structure differences
//               are printed, and a side-by-side (reference | now | 4x
//               difference) is written to render-tests/diff/<scene>.png.
//               "(looks like noise)" means the same picture with different
//               samples: brightness and 8x8 block averages barely moved, as
//               when a recompile reorders float operations
//   unstable    the scene does not render the same twice on this machine,
//               which is checked by rendering it again, so it cannot be compared
//   FAILED      a shader or JavaScript error, or a timeout
//   BLANK       with --smoke, the canvas came out all black
//
// CI runs --smoke (.github/workflows/ci.yml). A CI machine has no GPU, so its
// pixels cannot match references baked elsewhere, but it still catches a
// scene that fails to compile or throws. Every scene gets `ok`, FAILED or
// BLANK, and nothing is written.
//
// --energy runs the cases in render-tests/energy/cases.js instead of the
// scenes: lossless objects under a white sky, where every pixel must average
// to exactly 1 (see that file). It reads the average from the accumulation
// buffer as floats, and each case is `ok` or FAILED on its own. It needs no
// references, so it means the same on every machine and also runs in CI.
//
// The tracer is deterministic: the same code on the same machine renders the
// same bytes every time, because the seed is the pixel and the frame. A change
// to the engine that should alter nothing must come back `identical` or
// `rounding`, and anything else is a real change to look at. The references
// only mean something on the machine (GPU and Chrome) that baked them, and
// the script warns when that differs. Rebake deliberately, after looking.
//
// There are no dependencies. The script drives the installed Chrome over the
// DevTools protocol with Node's built-in WebSocket (CHROME_BIN overrides the
// path) and serves the scenes with the project's own Vite config.
import {contactSheet} from './contact-sheet.mjs';
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {root, listScenes} from './scenes.mjs';
import path from 'node:path';
import {createServer} from 'vite';

const baseDir = path.join(root, 'render-tests', 'baselines');
const diffDir = path.join(root, 'render-tests', 'diff');
const machineFile = path.join(baseDir, 'machine.txt');

const chrome =
    process.env.CHROME_BIN ??
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Arguments.
const args = process.argv.slice(2);
const thumbnails = args.includes('--thumbnails');
const denoise = args.includes('--denoise');
const transportAudit = args.includes('--transport-audit');
const galleryDir = path.join(root, 'render-tests', 'thumbnails');
let bake = false, smoke = false, energy = false, geometry = false, software = false, frames = null, W = null, H = null;
const wanted = [];
for(let i = 0; i < args.length; i++){
    if(args[i] === '--thumbnails' || args[i] === '--denoise' || args[i] === '--transport-audit') continue;
    if(args[i] === '--bake') bake = true;
    else if(args[i] === '--smoke') smoke = true;
    else if(args[i] === '--geometry') geometry = true;
    else if(args[i] === '--energy') energy = true;
    else if(args[i] === '--software') software = true;
    else if(args[i] === '--frames') frames = parseInt(args[++i], 10);
    else if(args[i] === '--size') [W, H] = args[++i].split('x').map((n) => parseInt(n, 10));
    else wanted.push(args[i]);
}
frames ??= denoise ? 4 : smoke ? 2 : energy ? 64 : 32;
W ??= energy ? 128 : 160;
H ??= energy ? 128 : 120;
const probes = geometry || transportAudit;
const modes = [denoise, thumbnails, bake, smoke, energy, geometry, transportAudit];
if(!(frames > 0) || !(W > 0) || !(H > 0) || (probes && wanted.length) || modes.filter(Boolean).length > 1){
    console.error('usage: node scripts/render-diff.mjs [--thumbnails | --bake | --smoke | --energy | --geometry | --transport-audit | --denoise] [--software] [--frames N] [--size WxH] [scene...]');
    process.exit(1);
}

// The scenes or, with --energy, the energy cases. The cases are listed once
// the Vite server is up: cases.js builds scene descriptions, which only load
// through Vite.
const pickScenes = (all, kind) => {
    for(const s of wanted){
        if(!all.includes(s)){
            console.error(`${kind} not found: ${s} (have: ${all.join(', ')})`);
            process.exit(1);
        }
    }
    return wanted.length ? wanted : all;
};
let scenes = energy || probes ? [] : pickScenes(listScenes(), 'Scene');
if(denoise && !wanted.length) scenes = ['glassball', 'gyroidSphere', 'prism'];
const comparing = !modes.some(Boolean);
if(comparing){
    const hasReference = name => existsSync(path.join(baseDir, `${name}.png`));
    const missing = wanted.filter(name => !hasReference(name));
    scenes = scenes.filter(hasReference);
    if(missing.length || !scenes.length){
        const names = missing.length ? ' ' + missing.join(' ') : '';
        console.error(`Missing local references. Save them before editing with npm run render-diff -- --bake${names}`);
        process.exit(1);
    }
}
if(!existsSync(chrome)){
    console.error(`Chrome not found at ${chrome} (set CHROME_BIN)`);
    process.exit(1);
}


// Install the test driver before scene creation. Limit the last batch
// to the remaining samples.
const pageSetup = (samples) => `(() => {
    window.runRenderTest = async (pt, updatePanel) => {
        if(${denoise}) window.testScene = {pt, updatePanel};
        // A saved view can be a diagnostic or a guide with its own sample count.
        pt.guides.target = Math.max(pt.guides.target, ${samples});
        let done = 0;
        while(done < ${samples}){
            await new Promise(requestAnimationFrame);
            pt.newFrame(${samples} - done);
            done = pt.display.samples;
        }
        window.renderedSamples = done;
    };
})();`;

// Runs in a page. Compares two PNG data URLs and returns the statistics,
// with the side-by-side as a data URL when they differ.
async function comparePngs(refUrl, nowUrl){
    const load = (u) => new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = u;
    });
    const [a, b] = await Promise.all([load(refUrl), load(nowUrl)]);
    if(a.width !== b.width || a.height !== b.height){
        return {size: `${a.width}x${a.height} vs ${b.width}x${b.height}`};
    }
    const w = a.width, h = a.height;
    const c = document.createElement('canvas');
    c.width = 3 * w;
    c.height = h;
    const g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(a, 0, 0);
    g.drawImage(b, w, 0);
    const A = g.getImageData(0, 0, w, h).data, B = g.getImageData(w, 0, w, h).data;
    const D = g.createImageData(w, h);
    const blk = 8, bw = Math.ceil(w / blk), bh = Math.ceil(h / blk);
    const ba = new Float64Array(bw * bh), bb = new Float64Array(bw * bh), bn = new Float64Array(bw * bh);
    let diffPx = 0, sumA = 0, sumB = 0;
    for(let y = 0; y < h; y++){
        for(let x = 0; x < w; x++){
            const i = 4 * (y * w + x);
            let d = 0, la = 0, lb = 0;
            for(let k = 0; k < 3; k++){
                d = Math.max(d, Math.abs(A[i + k] - B[i + k]));
                la += A[i + k];
                lb += B[i + k];
                D.data[i + k] = Math.min(255, 4 * Math.abs(A[i + k] - B[i + k]));
            }
            D.data[i + 3] = 255;
            if(d > 0) diffPx++;
            sumA += la;
            sumB += lb;
            const j = Math.floor(y / blk) * bw + Math.floor(x / blk);
            ba[j] += la;
            bb[j] += lb;
            bn[j] += 3;
        }
    }
    // Structure is the mean absolute difference of 8x8 block averages, as a
    // percentage of full scale. Reshuffled noise mostly averages out here.
    // Geometry that moved or is lit differently does not.
    let s = 0;
    for(let j = 0; j < ba.length; j++) s += Math.abs(ba[j] - bb[j]) / bn[j];
    const n = w * h;
    const out = {
        diffPct: 100 * diffPx / n,
        meanRef: sumA / (3 * n),
        meanNow: sumB / (3 * n),
        structure: 100 * s / ba.length / 255,
    };
    if(diffPx > 0){
        g.putImageData(D, 2 * w, 0);
        out.image = c.toDataURL('image/png');
    }
    return out;
}


// Runs in a page. Returns the brightest channel value in a PNG data URL,
// which is 0 for a blank image.
async function maxChannel(url){
    const i = new Image();
    await new Promise((res, rej) => {
        i.onload = res;
        i.onerror = rej;
        i.src = url;
    });
    const c = document.createElement('canvas');
    c.width = i.width;
    c.height = i.height;
    const g = c.getContext('2d', {willReadFrequently: true});
    g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, i.width, i.height).data;
    let m = 0;
    for(let k = 0; k < d.length; k += 4) m = Math.max(m, d[k], d[k + 1], d[k + 2]);
    return m;
}

// Runs in an energy-test page. Reads the accumulated average as floats from
// the accumulation target, which holds the linear values before the tone map
// and 8-bit rounding, and reduces it to the numbers the verdict needs.
function energyStats(){
    const {width, height, data: px} = window.__pt.render.image.read();
    let sum = 0, off = 0, lo = Infinity, hi = -Infinity;
    const n = width * height;
    for(let i = 0; i < px.length; i += 4){
        const v = (px[i] + px[i + 1] + px[i + 2]) / 3;
        sum += v;
        if(!(Math.abs(v - 1) <= 0.05)) off++;       // NaN counts as off
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
    }
    return {mean: sum / n, off: off / n, lo, hi, noisy: window.noisy};
}


// A minimal client for the DevTools protocol.
async function launchChrome(){
    const profile = mkdtempSync(path.join(tmpdir(), 'render-diff-'));
    const flags = [
        '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
        '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
        '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
        ...(software ? ['--use-angle=swiftshader'] : process.platform === 'darwin' ? ['--use-angle=metal'] : []),
        // GitHub's Ubuntu runners restrict the user namespaces that Chrome's
        // sandbox needs. CI only loads the project's own pages from localhost.
        ...(process.env.CI ? ['--no-sandbox'] : []),
        'about:blank',
    ];
    const proc = spawn(chrome, flags, {stdio: ['ignore', 'ignore', 'pipe']});
    const wsUrl = await new Promise((resolve, reject) => {
        let err = '';
        const t = setTimeout(() => reject(new Error('Chrome did not start: ' + err.slice(-500))), 20000);
        proc.stderr.on('data', (d) => {
            err += d;
            const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
            if(m){
                clearTimeout(t);
                resolve(m[1]);
            }
        });
        proc.on('exit', (code) => reject(new Error(`Chrome exited (${code}): ` + err.slice(-500))));
    });
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
        ws.onopen = res;
        ws.onerror = () => rej(new Error('DevTools connection failed'));
    });
    let nextId = 1;
    const waiting = new Map(), listeners = [];
    ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if(msg.id && waiting.has(msg.id)){
            const {resolve, reject} = waiting.get(msg.id);
            waiting.delete(msg.id);
            msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
        }else if(msg.method){
            for(const fn of listeners) fn(msg);
        }
    };
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
        const id = nextId++;
        waiting.set(id, {resolve, reject});
        ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}));
    });
    const close = () => {
        try{
            ws.close();
        }catch{}
        proc.kill();
        try{
            rmSync(profile, {recursive: true, force: true});
        }catch{}
    };
    return {send, listeners, close};
}

// Evaluate an expression in a page session and return its value.
async function evaluate(cdp, sessionId, expression){
    const r = await cdp.send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true}, sessionId);
    if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const png = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');
const dataUrl = (file) => 'data:image/png;base64,' + readFileSync(file).toString('base64');


// A private Vite cache leaves a running dev server alone.
const server = await createServer({
    root, configFile: path.join(root, 'vite.config.js'), logLevel: 'error',
    cacheDir: path.join(root, 'render-tests', '.vite'),
    server: {port: 0, host: '127.0.0.1'},
});
await server.listen();
const port = server.httpServer.address().port;
if(energy){
    const cases = (await server.ssrLoadModule('/render-tests/energy/cases.js')).default;
    scenes = pickScenes(Object.keys(cases), 'Energy case');
}
const cdp = await launchChrome();

let failed = 0, changed = 0, unstable = 0, machine = null;
if(thumbnails) mkdirSync(galleryDir, {recursive: true});
if(bake) mkdirSync(baseDir, {recursive: true});
if(comparing) rmSync(diffDir, {recursive: true, force: true});

// Render one scene in a fresh tab. Resolves to the canvas as a PNG data URL
// and rejects on a shader or JavaScript error or a timeout.
async function renderScene(scene){
    const {targetId} = await cdp.send('Target.createTarget', {url: 'about:blank'});
    const {sessionId} = await cdp.send('Target.attachToTarget', {targetId, flatten: true});
    const errors = [];
    const onEvent = (msg) => {
        if(msg.sessionId !== sessionId) return;
        if(msg.method === 'Runtime.exceptionThrown'){
            errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
        }else if(msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error'){
            errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
        }
    };
    cdp.listeners.push(onEvent);
    try{
        await cdp.send('Runtime.enable', {}, sessionId);
        await cdp.send('Page.enable', {}, sessionId);
        await cdp.send('Emulation.setDeviceMetricsOverride', {width: W, height: H, deviceScaleFactor: 1, mobile: false}, sessionId);
        await cdp.send('Page.addScriptToEvaluateOnNewDocument', {source: pageSetup(frames)}, sessionId);
        const page = energy ? `render-tests/energy/?case=${scene}` : `scenes/${scene}/`;
        await cdp.send('Page.navigate', {url: `http://127.0.0.1:${port}/${page}`}, sessionId);

        const deadline = Date.now() + 180000;
        while(!(await evaluate(cdp, sessionId, 'window.renderedSamples !== undefined')) && !errors.length){
            if(Date.now() > deadline) throw new Error(`timed out rendering ${frames} samples per pixel`);
            await sleep(100);
        }
        if(errors.length) throw new Error(errors[0].split('\n').slice(0, 4).join(' | '));

        const count = await evaluate(cdp, sessionId, 'window.renderedSamples');
        if(count !== frames) throw new Error(`expected ${frames} samples, rendered ${count}`);

        machine ??= product + ' | ' + await evaluate(cdp, sessionId, `(() => {
            const gl = document.createElement('canvas').getContext('webgl2');
            const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
            return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown GPU';
        })()`);
        if(denoise){
            const result = await evaluate(cdp, sessionId, "import('/render-tests/denoise/check.js').then(m => m.check(window.testScene))");
            if(errors.length) throw new Error(errors[0]);
            return result;
        }
        return await evaluate(cdp, sessionId, energy
            ? `(${energyStats.toString()})()`
            : `document.querySelector('body > canvas').toDataURL('image/png')`);
    }finally{
        cdp.listeners.splice(cdp.listeners.indexOf(onEvent), 1);
        await cdp.send('Target.closeTarget', {targetId}).catch(() => {});
    }
}

// Comparisons run in one blank tab of their own.
const {product} = await cdp.send('Browser.getVersion');
const cmpTarget = (await cdp.send('Target.createTarget', {url: 'about:blank'})).targetId;
const cmpSession = (await cdp.send('Target.attachToTarget', {targetId: cmpTarget, flatten: true})).sessionId;
const compare = (a, b) => evaluate(cdp, cmpSession, `(${comparePngs.toString()})(${JSON.stringify(a)}, ${JSON.stringify(b)})`);

try{
    if(probes){
        // Load a page on the Vite origin so the test can import the renderer.
        await cdp.send('Page.enable', {}, cmpSession);
        const loaded = new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Geometry test page did not load')), 15000);
            cdp.listeners.push(event => {
                if(event.sessionId !== cmpSession || event.method !== 'Page.loadEventFired') return;
                clearTimeout(timer);
                resolve();
            });
        });
        await cdp.send('Page.navigate', {url: `http://127.0.0.1:${port}/`}, cmpSession);
        await loaded;
        const expression = transportAudit
            ? "import('/render-tests/scenegen/transportAudit.js').then(m => m.measureTransport())"
            : "import('/render-tests/scenegen/geometry.js').then(m => m.checkGeometry())";
        console.log(await evaluate(cdp, cmpSession, expression));
    }
    for(const scene of scenes){
        const t0 = Date.now();
        let verdict, detail = '';
        try{
            const now = await renderScene(scene);
            const ref = path.join(baseDir, `${scene}.png`);

            if(denoise){
                verdict = 'ok';
                detail = now;
            }else if(energy){
                // In an exact case every path returns exactly 1, so the mean
                // is 1 to rounding and almost no pixel may stray: a dark rim
                // one pixel wide fails. A noisy case has per-sample weights
                // that only average to 1, so it is judged on the mean alone.
                const r = now;
                const meanOk = Math.abs(r.mean - 1) <= (r.noisy ? 0.01 : 0.002);
                const offOk  = r.noisy || r.off <= 0.002;
                verdict = meanOk && offOk ? 'ok' : 'FAILED';
                detail = `mean ${r.mean.toFixed(4)}, ${(100 * r.off).toFixed(2)}% of pixels off by > 5% `
                       + `(range ${r.lo.toFixed(3)}..${r.hi.toFixed(3)})${r.noisy ? ', noisy: mean only' : ''}`;
                if(verdict === 'FAILED') failed++;
            }else if(smoke){
                const m = await evaluate(cdp, cmpSession, `(${maxChannel.toString()})(${JSON.stringify(now)})`);
                if(m > 0){
                    verdict = 'ok';
                }else{
                    verdict = 'BLANK';
                    detail = 'the canvas is all black';
                    failed++;
                }
            }else if(thumbnails){
                writeFileSync(path.join(galleryDir, scene + '.png'), png(now));
                verdict = 'saved';
            }else if(bake){
                writeFileSync(ref, png(now));
                verdict = 'baked';
            }else{
                const r = await compare(dataUrl(ref), now);
                const bright = r.meanRef > 0 ? 100 * (r.meanNow - r.meanRef) / r.meanRef : 0;
                if(r.size){
                    verdict = 'CHANGED';
                    detail = `size ${r.size}`;
                }else if(r.diffPct === 0){
                    verdict = 'identical';
                }else if(r.diffPct < 2 && Math.abs(bright) < 0.5){
                    verdict = 'rounding';
                    detail = `${r.diffPct.toFixed(2)}% of pixels`;
                }else{
                    verdict = 'CHANGED';
                    detail = `${r.diffPct.toFixed(1)}% of pixels, brightness ${bright >= 0 ? '+' : ''}${bright.toFixed(1)}%, structure ${r.structure.toFixed(2)}`;
                    // The same picture drawn with different random samples
                    // moves many pixels but not the block averages or the
                    // overall brightness. A recompile can do this by
                    // reordering float operations. This is only a hint: a
                    // tiny real change looks the same.
                    if(r.structure < 0.05 && Math.abs(bright) < 0.3) detail += '  (looks like noise)';

                    // A scene that does not render the same twice cannot be
                    // compared. Render it again and check it against itself
                    // before calling it a change.
                    const again = await compare(now, await renderScene(scene));
                    if(again.diffPct > 0){
                        verdict = 'unstable';
                        detail = `renders differently every run (${again.diffPct.toFixed(1)}% of pixels between two runs), so this comparison means nothing`;
                    }
                }
                if(verdict === 'CHANGED'){
                    changed++;
                    if(r.image){
                        mkdirSync(diffDir, {recursive: true});
                        writeFileSync(path.join(diffDir, `${scene}.png`), png(r.image));
                    }
                }
                if(verdict === 'unstable') unstable++;
            }
        }catch(err){
            verdict = 'FAILED';
            detail = err.message;
            failed++;
        }
        const secs = ((Date.now() - t0) / 1000).toFixed(1).padStart(5);
        console.log(`${verdict.padEnd(9)} ${secs}s  ${scene.padEnd(24)} ${detail}`);
    }

    if(thumbnails && !failed){
        const entries = listScenes().flatMap(name => {
            const file = path.join(galleryDir, name + '.png');
            return existsSync(file) ? [[name, dataUrl(file)]] : [];
        });
        const sheet = await evaluate(cdp, cmpSession,
            `(${contactSheet.toString()})(${JSON.stringify(entries)},8,216)`);
        writeFileSync(path.join(galleryDir, 'contact.jpg'), png(sheet));
        console.log(`${entries.length} previews in render-tests/thumbnails/contact.jpg`);
    }
    if(denoise || smoke || energy || thumbnails){
        if(machine) console.log(`\n(rendered with ${machine})`);
    }else if(bake && machine){
        writeFileSync(machineFile, `${machine}\n${W}x${H}, ${frames} samples per pixel\n`);
    }else if(machine && existsSync(machineFile)){
        const bakedOn = readFileSync(machineFile, 'utf8').split('\n')[0];
        if(bakedOn !== machine){
            console.log(`\nnote: the references were baked on\n  ${bakedOn}\nbut this run used\n  ${machine}\nso differences may just be the machine.`);
        }
    }
}finally{
    cdp.close();
    await server.close();
}

if(energy){
    console.log(`${scenes.length} energy cases: ${scenes.length - failed} ok, ${failed} failed`);
}else if(smoke){
    console.log(`${scenes.length} scenes: ${scenes.length - failed} ran, ${failed} failed`);
}else if(comparing){
    console.log(`\n${scenes.length} scenes: ${changed} changed, ${failed} failed` + (unstable ? `, ${unstable} unstable` : '') +
        (changed ? ` (side-by-sides in render-tests/diff/)` : ''));
}
if(failed || changed) process.exitCode = 1;
