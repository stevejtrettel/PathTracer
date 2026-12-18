// Render one scene to a PNG without opening a window.
//
//   npm run render -- glassball
//   npm run render -- honeyAgate --size 1600x1200 --samples 400 --out honey.png
//   npm run render -- honeyAgate --samples 200 --denoise
//
//   --size WxH     the window the scene is fitted into (default 1200x800).
//                  A scene with its own aspect ratio fills as much as fits.
//   --samples N    samples per pixel (default 200)
//   --denoise      filter the finished image (needs WebGPU in Chrome)
//   --out FILE     where to write (default renders/<scene>.png, ignored by Git)
//
// It uses the saved camera and settings of the scene, the installed Chrome
// and this machine's GPU. CHROME_BIN overrides the path to Chrome.
import {chrome, launchChrome, evaluate, sleep} from './chrome.mjs';
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {root, hasScene} from './scenes.mjs';
import path from 'node:path';
import {createServer} from 'vite';

const args = process.argv.slice(2);
const option = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i === -1 ? fallback : args.splice(i, 2)[1];
};
const size = option('--size', '1200x800');
const samples = parseInt(option('--samples', '200'), 10);
const denoise = args.includes('--denoise');
if(denoise) args.splice(args.indexOf('--denoise'), 1);
const [scene] = args;
const out = path.resolve(option('--out', path.join(root, 'renders', `${scene}.png`)));
const [width, height] = size.split('x').map(Number);

const usage = 'usage: npm run render -- <scene> [--size WxH] [--samples N] [--denoise] [--out file.png]';
if(args.length !== 1 || !(width > 0) || !(height > 0) || !(samples > 0)){
    console.error(usage);
    process.exit(1);
}
if(!hasScene(scene)){
    console.error(`Unknown scene '${scene}'`);
    process.exit(1);
}
if(!existsSync(chrome)){
    console.error(`Chrome not found at ${chrome} (set CHROME_BIN)`);
    process.exit(1);
}

// The page calls this once the tracer exists. It samples, then filters.
const driver = `window.runRenderTest = async (pt) => {
    const frame = () => new Promise(requestAnimationFrame);
    pt.guides.target = Math.max(pt.guides.target, 64);
    while(pt.render.samples < ${samples}){
        await frame();
        pt.newFrame(${samples} - pt.render.samples);
        window.renderProgress = pt.render.samples;
    }
    if(${denoise}){
        if(!pt.canDenoise) throw new Error('Denoising needs WebGPU, which this Chrome did not provide');
        pt.denoise(true);
        while(!pt.preferDenoised){
            await frame();
            pt.newFrame();
            if(!pt.denoiser.busy && !pt.denoiser.pending && !pt.preferDenoised) throw new Error('The denoiser stopped without a result');
        }
        await frame();
        pt.newFrame();
    }
    window.renderDone = true;
};`;

const server = await createServer({
    root, configFile: path.join(root, 'vite.config.js'), logLevel: 'error',
    cacheDir: path.join(root, 'render-tests', '.vite'),
    server: {port: 0, host: '127.0.0.1'},
});
await server.listen();
const port = server.httpServer.address().port;
const cdp = await launchChrome();

let failure = null;
try{
    const {targetId} = await cdp.send('Target.createTarget', {url: 'about:blank'});
    const {sessionId} = await cdp.send('Target.attachToTarget', {targetId, flatten: true});
    const errors = [];
    cdp.listeners.push((msg) => {
        if(msg.sessionId !== sessionId) return;
        if(msg.method === 'Runtime.exceptionThrown'){
            errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
        }else if(msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error'){
            errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
        }
    });
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false}, sessionId);
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {source: driver}, sessionId);
    await cdp.send('Page.navigate', {url: `http://127.0.0.1:${port}/scenes/${scene}/`}, sessionId);

    // Give up only when the sample count stops rising.
    let last = -1, lastChange = Date.now();
    while(!(await evaluate(cdp, sessionId, 'window.renderDone === true'))){
        if(errors.length) throw new Error(errors[0].split('\n').slice(0, 4).join(' | '));
        const now = await evaluate(cdp, sessionId, 'window.renderProgress ?? 0');
        if(now !== last){
            last = now;
            lastChange = Date.now();
            if(process.stdout.isTTY) process.stdout.write(`\r${scene}: ${now} / ${samples} samples`);
        }else if(Date.now() - lastChange > 300000){
            throw new Error('no progress for five minutes');
        }
        await sleep(250);
    }
    if(process.stdout.isTTY) process.stdout.write('\n');
    if(errors.length) throw new Error(errors[0].split('\n').slice(0, 4).join(' | '));

    const image = await evaluate(cdp, sessionId, `(() => {
        const canvas = document.querySelector('body > canvas');
        return {url: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height};
    })()`);
    mkdirSync(path.dirname(out), {recursive: true});
    writeFileSync(out, Buffer.from(image.url.split(',')[1], 'base64'));
    console.log(`Wrote ${out} (${image.width}x${image.height}, ${samples} samples per pixel${denoise ? ', denoised' : ''})`);
}catch(error){
    failure = error;
}finally{
    cdp.close();
    await server.close();
}
if(failure){
    console.error(`\nRender failed: ${failure.message}`);
    process.exit(1);
}
