// Run in a fresh Chrome tab with the actual scene, panel and GPU.
import {View} from '../../js/views.js';

function checkThat(ok, message){
    if(!ok) throw Error(message);
}

async function until(done){
    const end = performance.now() + 60000;
    while(!done()){
        if(performance.now() > end) throw Error('Timed out waiting for ' + done);
        await new Promise(requestAnimationFrame);
    }
}

export async function check({pt, updatePanel}){
    const {render, guides, display, denoiser: d, canvas} = pt;
    const frame = () => { pt.newFrame(1); updatePanel(); };
    const screen = () => canvas.toDataURL();
    const pixels = () => render.image.read().data;
    const n = render.samples;
    const reference = pixels();
    checkThat(n && !guides.samples && !d.busy, 'Unexpected background work');
    checkThat(!performance.getEntriesByType('resource').some(r => r.name.includes('.tza')), 'Eager weights');

    checkThat(pt.motionView === View.OPTICAL_PREVIEW, 'Default navigation preview');
    pt.cameraMoved();
    frame();
    pt.noteMotion();
    frame();
    checkThat(!render.samples && !guides.samples && pt.preview.samples === 2
        && display.source.view === View.OPTICAL_PREVIEW, 'Optical motion preview');
    pt.cameraMoved();
    frame();
    checkThat(pt.preview.samples === 1, 'Motion reset');
    pt.lastMotion -= 1000;
    frame();
    checkThat(render.samples === 1 && display.source === render, 'Settled Render');
    pt.reset();
    for(let i = 0; i < n; i++){
        pt.selectedView = i % 2 ? View.VISIBLE_ALBEDO : View.VISIBLE_NORMALS;
        frame();
        pt.selectedView = View.HEATMAP;
        frame();
    }
    checkThat(render.samples === n && guides.samples === n, 'Shared guide count');
    checkThat(pixels().every((x,i) => x === reference[i]), 'Interleaving changed raw floats');
    pt.selectedView = View.RENDER;
    pt.show(View.RENDER);
    updatePanel();
    const raw = screen();
    const pick = () => pt.pickPoint(canvas.width/2, canvas.height/2).dist;
    const distance = pick();
    const request = document.querySelector('.gui-denoise');
    checkThat(!!request, 'WebGPU required');
    const resume = document.querySelector('.gui-footer > .gui-actions > button:first-child');
    const pauseKey = () => window.dispatchEvent(new KeyboardEvent('keydown', {key:'p'}));
    // Choosing an output size must not restart or resample the current image.
    const lock = document.querySelector('.gui-render');
    const output = document.querySelector('[aria-label="Resolution"]');
    const choose = label => {
        output.value = label;
        checkThat(output.selectedIndex >= 0, 'Missing resolution ' + label);
        output.dispatchEvent(new Event('change'));
        updatePanel();
    };
    const liveLabel = canvas.width + ' × ' + canvas.height;
    checkThat(output.value === liveLabel, 'Expected live pixel dimensions');
    choose(output.options[1].text);
    checkThat(lock.textContent.includes('Start New Render') && render.samples === n, 'Sizing reset Live');
    choose(liveLabel);
    checkThat(lock.textContent.includes('Continue Render'), 'Missing continuation');
    const image = render.image;
    const pose = JSON.stringify(pt.camera.pose());
    lock.click();
    updatePanel();
    checkThat(pt.rendering && render.image === image && render.samples === n && guides.samples === n, 'Lock lost samples');
    checkThat(pixels().every((x,i) => x === reference[i]), 'Lock changed pixels');
    const res = pt.tracer.res;
    pt.resize({x:90,y:90});
    pt.setAspect(2);
    canvas.dispatchEvent(new WheelEvent('wheel', {deltaY:50}));
    canvas.dispatchEvent(new MouseEvent('dblclick', {clientX:50,clientY:50}));
    canvas.dispatchEvent(new MouseEvent('mousedown'));
    window.dispatchEvent(new MouseEvent('mousemove', {clientX:30,clientY:30}));
    document.dispatchEvent(new KeyboardEvent('keydown', {code:'ArrowUp'}));
    pt.handleInput();
    checkThat(pt.tracer.res === res && JSON.stringify(pt.camera.pose()) === pose && render.samples === n, 'Unlocked input');
    pt.batch.size = 7;
    request.click();
    checkThat(pt.paused && d.pending, 'Manual request must freeze Render immediately');
    const initial = guides.samples;
    frame();
    checkThat(guides.samples === Math.min(initial + 7, guides.target), 'Guide batch size');
    pauseKey();
    checkThat(pt.paused && resume.disabled, 'Resumed during guide preparation');
    for(let i = 0; i <= guides.target && d.pending; i++){
        frame();
        checkThat(render.samples === n, 'Light advanced during guide preparation');
    }
    checkThat(!d.pending && d.job && guides.samples === guides.target, 'Exact guide target');
    frame();
    checkThat(render.samples === n && pt.paused, 'Light advanced while filtering');
    await until(() => !d.busy);
    frame();
    checkThat(d.result?.samples === n && d.result.guideSamples === guides.target, d.error || 'Snapshot counts');
    checkThat(pt.paused && display.denoised && !resume.disabled, 'Expected Denoised and Resume');
    document.querySelector('[aria-label="Display Render"]').click();
    frame();
    checkThat(render.samples === n && screen() === raw && !display.denoised, 'Paused comparison');
    const first = d.result;
    const packed = guides.packed;
    const albedo = packed.albedo.data.slice();
    const {width: w, height: h, data} = guides.normals.image.read();
    for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
        const src = 4 * (y*w + x), dst = 4 * ((h-1-y)*w + x);
        for(let c = 0; c < 3; c++){
            const expected = 255 * (0.5 + 0.5 * data[src+c]);
            checkThat(Math.abs(packed.normal.data[dst+c] - expected) <= 0.51, 'Normal packing');
        }
        checkThat(packed.normal.data[dst+3] === 255, 'Picking distance leaked into guides');
    }
    document.querySelector('[aria-label="Display Denoised"]').click();
    frame();
    checkThat(display.denoised && screen() !== raw && pick() === distance, 'Filtered display or picking');
    const filtered = screen();
    const exposure = display.values.exposure;
    display.updateUniforms({exposure: 0});
    frame();
    checkThat(screen() !== filtered && d.result === first, 'Exposure invalidated result');
    display.updateUniforms({exposure});
    frame();

    // Capture actual PNGs without leaving files in the downloads folder.
    const files = [];
    HTMLAnchorElement.prototype.click = function(){ files.push(this); };
    async function saved(expected, suffix){
        await until(() => files.length);
        const file = files.shift();
        checkThat(file.download.endsWith(suffix), file.download);
        const blob = await (await fetch(file.href)).blob();
        const url = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(blob);
        });
        checkThat(url === expected, 'Saved the wrong image for ' + suffix);
    }
    await pt.saveImage();
    await saved(filtered, '_denoised.png');

    const quality = document.querySelector('[aria-label="Denoise quality"]');
    quality.value = 'High';
    quality.dispatchEvent(new Event('change'));
    request.click();
    frame();
    checkThat(d.job && d.result === first && display.denoised, 'Lost previous result');
    await until(() => !d.busy);
    frame();
    checkThat(d.result?.highQuality && d.result.samples === n && render.samples === n && pt.paused, d.error || 'Refresh counts');
    resume.click();
    frame();
    checkThat(pt.rendering && !display.denoised && display.samples === n+1 && d.result.samples === n, 'Resume needs raw light');
    const high = d.result;
    const current = render.image;
    lock.click();
    updatePanel();
    checkThat(!pt.rendering && render.image === current && render.samples === n+1 && d.result === high && guides.packed === packed, 'Return lost accumulation');
    pt.startRender({...pt.tracer.res});
    checkThat(pt.rendering && render.image === current && d.result === high && guides.packed === packed, 'Same-size lock lost results');
    pt.returnToLive();
    updatePanel();
    pt.selectedView = View.VISIBLE_NORMALS;
    frame();
    checkThat(pt.selectedView === View.VISIBLE_NORMALS && guides.packed === packed, 'Guide reuse or view');
    checkThat(packed.albedo.data.every((x,i) => x === albedo[i]), 'Modified cached guides');
    pt.stopAt = pt.saveEvery = n+3;
    frame();
    checkThat(pt.paused && display.source === guides.normals, 'Guide at checkpoint');
    const normals = screen();
    display.show(render);
    await saved(screen(), '_' + (n+3) + 'spp_' + canvas.width + 'x' + canvas.height + '.png');
    frame();
    await pt.saveImage();
    await saved(normals, '_Visible_Normals.png');

    pt.selectedView = View.RENDER;
    frame();
    document.querySelector('[aria-label="Display Denoised"]').click();
    frame();
    checkThat(display.denoised && display.samples === n, 'Old result unavailable after Resume');
    request.click();
    frame();
    checkThat(d.job, 'Expected active job');
    const width = canvas.width;
    pt.resize({x:width+1, y:canvas.height});
    frame();
    checkThat(canvas.width === width && display.denoised, 'Paused resize lost the result');
    pt.reset();
    checkThat(!pt.canDenoise && d.job.controller.signal.aborted, 'Stale job');
    pt.paused = false;
    frame();
    await until(() => !d.busy);
    checkThat(!d.result && canvas.width === width+1 && render.samples === 1, 'Invalidation');

    // Cancelling preserves partial guides and the frozen light.
    pt.denoise();
    frame();
    checkThat(guides.samples === 1 && d.pending && render.samples === 1, 'First guide');
    request.click();
    frame();
    checkThat(!d.busy && pt.paused && guides.samples === 1, 'Cancel did not hold');
    pauseKey();
    frame();
    checkThat(!pt.paused && render.samples === 2, 'Resume after cancel');

    // Queue a larger image while Live continues at the full window size.
    pt.fitToWindow();
    frame();
    const live = render.image;
    const {x, y} = pt.tracer.res;
    const presets = Array.from(output.options).slice(1, -2).map(option => option.text);
    let previous = Math.max(x,y);
    for(const label of presets){
        const edge = Math.max(...label.split(' × ').map(Number));
        checkThat(edge > previous && edge <= pt.maxTextureSize, 'Invalid preset ' + label);
        previous = edge;
        choose(label);
        checkThat(lock.textContent.includes(output.value), 'Wrong output dimensions');
    }
    checkThat(pt.matchesFilm(pt.renderSize('width', 1)), 'Below window resolution');
    choose(presets[0]);
    const [presetWidth, presetHeight] = output.value.split(' × ').map(Number);
    checkThat(render.image === live && render.samples === 1, 'Queued size replaced Live');
    frame();
    checkThat(canvas.width === x && canvas.height === y && pt.matchesFilm({x,y}) && render.samples === 2, 'Queued size interrupted Live');
    lock.click();
    frame();
    checkThat(pt.rendering && canvas.width === presetWidth && canvas.height === presetHeight && render.samples === 1, 'Preset resolution lock');
    checkThat(Math.abs(canvas.clientWidth-x) <= 1 && Math.abs(canvas.clientHeight-y) <= 1, 'Large render did not fit the window');
    lock.click();
    checkThat(!pt.rendering && canvas.width === x && canvas.height === y && !render.samples, 'Return to Live resolution');

    pt.setAspect(16/9);
    updatePanel();
    choose('3840 × 2160');
    pt.setAspect(2/3);
    updatePanel();
    checkThat(output.value === '2560 × 3840', 'Portrait lost the long edge');
    pt.setAspect(3/2);
    updatePanel();
    checkThat(output.value === '3840 × 2560', 'Stale dimensions after reframing');
    const print = pt.renderSize('width', 3000);
    checkThat(print.x === 3000 && print.y === 2000, 'Print aspect picked up Live rounding');
    checkThat(pt.renderSize('height', 2000).x === 3000, 'Custom height');

    // Reproduce a failed first guide draw at a coincident save and stop.
    pt.startRender({x:128,y:96});
    checkThat(!render.samples && !guides.samples && !d.result, 'Custom size kept incompatible samples');
    pt.stopAt = pt.saveEvery = 4;
    pt.selectedView = View.VISIBLE_ALBEDO;
    pt.batch.size = 12;
    let failedAt;
    guides.sample = () => {
        failedAt = render.samples;
        throw Error('Injected guide failure');
    };
    pt.newFrame();
    frame();
    checkThat(failedAt === 4 && pt.paused && render.samples === 4 && display.source === render, 'Missed custom stop');
    await saved(screen(), '_4spp_128x96.png');
    checkThat(!files.length && !pt.gl.getError(), 'Extra download or WebGL error');
    return 'Standard and High, ' + first.guideSamples + ' guide spp, raw floats, lock, resume, saves and custom stop';
}
