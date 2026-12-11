import Panel from "./gui/Panel.js";
import {el, control, toggle, button, numberField, select, section, isTypingTarget} from "./gui/widgets.js";
import {withValues, toUniformValue} from "./shaderData/knobs.js";
import {cameraKnobs, renderKnobs, debugKnobs} from "./shaderData/engineKnobs.js";
import {saveToScene, downloadSettings} from "./saveSettings.js";


//-------------------------------------------------
// THE PANEL
//-------------------------------------------------
// buildPanel makes the panel: six tabs, each built by its own function below.


function buildPanel(pathtracer){

    //X saves an image, P pauses and resumes (not while typing in a field)
    window.addEventListener('keydown', (e) => {
        if(e.repeat || isTypingTarget(document.activeElement)) return;
        if(e.key === 'x' || e.key === 'X') pathtracer.saveImage();
        if(e.key === 'p' || e.key === 'P') pathtracer.paused = !pathtracer.paused;
    });

    //the knobs: the engine's, with this scene's values, and the scene's own
    const uiParams = pathtracer.settings.uiParams;
    const knobs = {
        camera:  withValues(cameraKnobs,  uiParams),
        render:  withValues(renderKnobs,  uiParams),
        debug:   withValues(debugKnobs,   uiParams),
        scene:   pathtracer.settings.params ?? [],
    };

    //what every knob is at right now. this is what gets saved
    const values = {};
    for(let k of [...knobs.camera, ...knobs.render, ...knobs.debug, ...knobs.scene]){
        values[k.name] = k.value;
    }

    //sliders synced across tabs (e.g. Exposure in both Camera tab and HD bar)
    const syncedRows = {};
    const trackRow = (name, row) => { (syncedRows[name] ??= []).push(row); return row; };

    //what a widget calls when its knob changes: record the value, send it
    //to the shader, and start the render over
    const wire = (knob) => (value) => {
        //display-pass knobs (exposure) stay live even in HD mode; everything else locks
        if(pathtracer.rendering && knob.pass !== 'display') return;
        values[knob.name] = value;
        if(knob.pass === 'display'){
            pathtracer.display.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
            for(let row of syncedRows[knob.name] ?? []) row.sync?.(value);
            return;
        }
        pathtracer.tracer.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
        pathtracer.reset();
    };

    //what every tab is handed
    const ui = {pathtracer, knobs, values, wire, trackRow};

    const panel = new Panel();

    //the HD mode bar: sits outside the locked tab bodies so you can adjust
    //exposure, save, pause/resume, or exit HD mode at any time
    const hdBar        = el('div', 'gui-hd-bar');
    const hdStatus     = el('div', 'gui-pose');
    const exposureKnob = knobs.camera.find((k) => k.name === 'exposure');
    const hdExposure   = trackRow('exposure', control(exposureKnob, wire(exposureKnob)));
    const hdSaveBtn    = button('Save Image', () => pathtracer.saveImage());
    const hdPauseBtn   = button('Pause', () => { pathtracer.paused = !pathtracer.paused; });
    const hdExitBtn    = button('Exit HD Render', () => pathtracer.exitHD());
    hdExitBtn.classList.add('gui-stop');
    hdBar.append(hdStatus, hdExposure, hdSaveBtn, hdPauseBtn, hdExitBtn);
    panel.panel.append(hdBar);

    //the tabs. three of them have a readout, and give back how to update it
    sceneTab(panel.tab('Scene'), ui);
    const refreshPose    = cameraTab(panel.tab('Camera'), ui);
    debugTab(panel.tab('Debug'), ui);
    const refreshSamples = renderTab(panel.tab('Render'), ui);
    const refreshHd      = exportTab(panel.tab('Export'), ui, hdStatus, hdPauseBtn);
    helpTab(panel.tab('Help'));

    //every frame: update the readouts, and grey out the tabs during a big render
    const refresh = () => {
        refreshPose();
        refreshSamples();
        panel.el.classList.toggle('rendering', pathtracer.rendering);
        refreshHd();
        requestAnimationFrame(refresh);
    };
    refresh();
}


//show a message on a button for a moment, then its own label again
function flash(btn, msg){
    btn.textContent = msg;
    setTimeout(() => { btn.textContent = btn.dataset.label; }, 1200);
}


//-------------------------------------------------
// Scene: the scene's knobs
//-------------------------------------------------

function sceneTab(tab, {knobs, wire}){
    for(let k of knobs.scene) tab.append(control(k, wire(k)));
}


//-------------------------------------------------
// Camera: the lens, focus peaking, flying, and where the camera is
//-------------------------------------------------

function cameraTab(tab, {pathtracer, knobs, values, wire, trackRow}){

    let focusKnob = null, focusRow = null;
    for(let k of knobs.camera){
        let row = control(k, wire(k));
        if(k.name === 'exposure') trackRow('exposure', row);
        if(k.name === 'focalLength'){ focusKnob = k; focusRow = row; }
        tab.append(row);
    }

    //Alt-click or double-click on the canvas sets Focus Distance to that point
    if(focusKnob && focusRow){
        pathtracer.controls.onFocus = (dist) => {
            let v = Math.min(focusKnob.max, Math.max(focusKnob.min, Math.round(dist * 100) / 100));
            wire(focusKnob)(v);
            focusRow.sync?.(v);
        };
    }

    //focus peaking: a debug view (uDebugMode 5) that colors what is in
    //focus. it sits here with the lens it is for
    const focusBandKnob = knobs.debug.find((k) => k.name === 'dbgFocusBand');
    tab.append(section('Focus Aid'));
    tab.append(toggle({label: 'Focus Peaking', value: values.uDebugMode === 5}, (on) => {
        if(pathtracer.rendering) return;
        let v = on ? 5 : 0;
        values.uDebugMode = v;
        pathtracer.tracer.updateUniforms({ uDebugMode: v });
        pathtracer.reset();
    }));
    tab.append(control(focusBandKnob, wire(focusBandKnob)));

    //how fast the keys fly the camera (not saved)
    tab.append(section('Fly'));
    tab.append(control({label: 'Speed', type: 'float', min: 0.1, max: 10, step: 0.1, value: pathtracer.controls.speed},
        (v) => { pathtracer.controls.speed = v; }));
    tab.append(toggle({label: 'Mouse Controls', value: pathtracer.controls.mouseEnabled},
        (on) => { pathtracer.controls.mouseEnabled = on; }));

    //where the camera is
    tab.append(section('Pose'));
    const pose = el('div', 'gui-pose');
    tab.append(pose);

    //level the horizon (zero roll), or return to the scene's saved pose
    tab.append(button('Level Camera', () => {
        pathtracer.controls.level();
        pathtracer.syncCamera();
    }));
    tab.append(button('Reset Camera', () => {
        pathtracer.controls.reset();
        pathtracer.syncCamera();
    }));

    //copy the camera's position and facing, to paste into a settings.js
    const copyBtn = button('Copy Pose', () => {
        navigator.clipboard.writeText(pathtracer.printLocation()).then(
            () => flash(copyBtn, 'Copied!'),
            () => flash(copyBtn, 'Copy failed'),
        );
    });
    copyBtn.dataset.label = 'Copy Pose';
    tab.append(copyBtn);

    return () => {
        let p = pathtracer.camera.position;
        pose.textContent = `x ${p.x.toFixed(2)}   y ${p.y.toFixed(2)}   z ${p.z.toFixed(2)}`;
    };
}


//-------------------------------------------------
// Debug: the debug views (glsl/tracer/trace/debugPass.glsl)
//-------------------------------------------------

//(focus peaking, view 5, is on the Camera tab)
const DEBUG_VIEWS = [
    ['Off (path trace)', 0],
    ['Lit Preview',      1],
    ['Normals',          2],
    ['Cost Heatmap',     3],
    ['DE Quality',       4],
];

function debugTab(tab, {knobs, values, wire}){
    const modeKnob  = knobs.debug.find((k) => k.name === 'uDebugMode');
    const scaleKnob = knobs.debug.find((k) => k.name === 'dbgHeatScale');
    tab.append(select('Mode', DEBUG_VIEWS, values.uDebugMode, wire(modeKnob)));
    tab.append(control(scaleKnob, wire(scaleKnob)));
}


//-------------------------------------------------
// Render: quality, the size and shape of the view, and the samples
//-------------------------------------------------

// the shapes the canvas can take: [label, width/height]. null = fill the window
const ASPECTS = [
    ['Fill',        null],
    ['1:1',         1],
    ['3:2',         3/2],
    ['2:3',         2/3],
    ['16:9',        16/9],
    ['9:16',        9/16],
    ['√2',          Math.SQRT2],
    ['portrait √2', 1/Math.SQRT2],
];

function renderTab(tab, {pathtracer, knobs, wire}){
    for(let k of knobs.render) tab.append(control(k, wire(k)));

    //how much of the canvas is traced. Half and Quarter trace fewer
    //pixels and stretch them up: blocky but fast
    tab.append(select('Scale', [['Full', 1], ['Half', 0.5], ['Quarter', 0.25]], 1,
        (scale) => pathtracer.setViewScale(scale)));

    //draw a fast Lit Preview frame while the camera moves, then resume path
    //tracing once it stops (remembered across scenes)
    tab.append(toggle({label: 'Preview While Moving', value: pathtracer.previewWhileMoving},
        (on) => pathtracer.setPreviewWhileMoving(on)));

    //the canvas's shape. starts at the scene's settings.aspect
    tab.append(select('Aspect', ASPECTS, pathtracer.aspect,
        (aspect) => pathtracer.setAspect(aspect)));

    //samples so far, pause, start over
    tab.append(section('Samples'));
    const spp = el('div', 'gui-pose');
    tab.append(spp);
    const pauseBtn = button('Pause', () => { pathtracer.paused = !pathtracer.paused; });
    tab.append(pauseBtn);
    tab.append(button('Reset Samples', () => pathtracer.reset()));

    return () => {
        let n    = Math.floor(pathtracer.frameCount);
        let tail = pathtracer.paused ? ' · paused'
                 : pathtracer.samplesPerSec > 0 ? ` · ${fmtRate(pathtracer.samplesPerSec)}`
                 : '';
        spp.textContent = `${n} spp${tail}`;
        pauseBtn.textContent = pathtracer.paused ? 'Resume' : 'Pause';
    };
}


//-------------------------------------------------
// Export: saving images, checkpoints, HD mode, and scene settings
//-------------------------------------------------

function fmtRate(rate){
    return rate >= 10 ? `${Math.round(rate)} spp/s` : `${rate.toFixed(1)} spp/s`;
}

// seconds as a short duration: "42s", "3m 12s", "1h 05m"
function fmtDuration(secs){
    secs = Math.max(0, Math.round(secs));
    if(secs < 60)   return `${secs}s`;
    if(secs < 3600) return `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s`;
    return `${Math.floor(secs / 3600)}h ${String(Math.floor(secs / 60) % 60).padStart(2, '0')}m`;
}

function exportTab(tab, {pathtracer, values}, hdStatus, hdPauseBtn){

    tab.append(button('Save Image', () => pathtracer.saveImage()));

    //Save to Scene writes settings.js through the dev server, so it is
    //only there in development. Download Settings works anywhere.
    if(import.meta.env.DEV){
        const saveBtn = button('Save to Scene', () => {
            saveToScene(pathtracer, values).then((how) => flash(saveBtn, how));
        });
        saveBtn.dataset.label = 'Save to Scene';
        tab.append(saveBtn);
    }
    tab.append(button('Download Settings', () => downloadSettings(pathtracer, values)));

    //auto-save checkpoints and optional stop — work identically in live and HD mode
    tab.append(section('Auto Save'));
    tab.append(numberField('Save Every (spp, 0 = off)', pathtracer.saveEvery,
        (v) => { pathtracer.saveEvery = Math.max(0, Math.round(v)); }));
    tab.append(numberField('Stop At (spp, 0 = never)', pathtracer.stopAt,
        (v) => { pathtracer.stopAt = Math.max(0, Math.round(v)); }));

    //HD mode: lock the canvas to a larger size matching the current aspect
    //ratio and keep rendering (saving at checkpoints) until paused or exited.
    tab.append(section('HD Render'));
    let hd = { fix: 'w', size: window.innerWidth * 2 };

    const fullSize = () => {
        let h = pathtracer.canvas.height || 1;
        let aspect = pathtracer.canvas.width / h;
        return hd.fix === 'w'
            ? { w: hd.size, h: Math.round(hd.size / aspect) }
            : { w: Math.round(hd.size * aspect), h: hd.size };
    };

    const sizeRow = numberField('Width', hd.size, (v) => hd.size = v);
    tab.append(select('Fix', [['Width', 'w'], ['Height', 'h']], 'w', (d) => {
        hd.fix = d;
        sizeRow.querySelector('.knob-label').textContent = (d === 'w') ? 'Width' : 'Height';
    }));
    tab.append(sizeRow);
    tab.append(button('Start HD Render', () => {
        let s = fullSize();
        pathtracer.startHD(s.w, s.h);
    }));

    const hdInfo = el('div', 'gui-pose');
    tab.append(hdInfo);

    return () => {
        let p = pathtracer.hdProgress();
        if(p){
            let rate  = pathtracer.samplesPerSec || p.rate;
            let state = pathtracer.paused ? ' · paused'
                      : (rate > 0 ? ` · ${fmtRate(rate)}` : '')
                        + (p.eta !== null ? ` · ${fmtDuration(p.eta)} to ${pathtracer.stopAt > 0 ? 'stop' : 'save'}` : '');
            hdStatus.textContent   = `${p.w}×${p.h} · ${p.done} spp${state}`;
            hdPauseBtn.textContent = pathtracer.paused ? 'Resume' : 'Pause';
        } else {
            let want = fullSize();
            let s = pathtracer.hdSize(want.w, want.h);
            hdInfo.textContent = `${s.w}×${s.h}` + (s.clamped ? ` (clamped to max texture size)` : '');
        }
    };
}


//-------------------------------------------------
// Help: what the keys and the mouse do
//-------------------------------------------------

const PANEL_KEYS = [
    ['H',      'show / hide panel'],
    ['X',      'save image'],
    ['P',      'pause / resume'],
    ['= / −',  'nudge selected slider'],
];

const KNOB_KEYS = [
    ['click name',         'select for = / − nudging'],
    ['double-click name',  'reset to the scene\'s value'],
    ['click value',        'type a value (Enter / Esc)'],
];

// the same keys as js/Controls.js
const CAMERA_KEYS = [
    ['↑ / ↓',      'move forward / back'],
    ['← / →',      'move left / right'],
    ["' / /",      'move up / down'],
    ['W / S',      'pitch up / down'],
    ['A / D',      'yaw left / right'],
    ['Q / E',      'roll'],
    ['Shift',      'hold to move faster'],
];

const MOUSE_KEYS = [
    ['drag',                 'orbit around pivot'],
    ['right / shift drag',   'pan camera & pivot'],
    ['scroll / pinch',       'zoom toward pivot'],
    ['Alt-click / dblclick', 'set pivot & focus on point'],
];

function helpTab(tab){
    const list = (title, keys) => {
        tab.append(section(title));
        let box = el('div', 'gui-keys');
        for(let [k, d] of keys) box.append(el('span', 'key', k), el('span', 'desc', d));
        tab.append(box);
    };
    list('Panel',       PANEL_KEYS);
    list('Knobs',       KNOB_KEYS);
    list('Camera Keys', CAMERA_KEYS);
    list('Mouse',       MOUSE_KEYS);
}


export default buildPanel;
