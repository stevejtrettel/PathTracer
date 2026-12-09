import Panel from "./gui/Panel.js";
import {el, control, toggle, button, numberField, select, section, setEnabled, isTypingTarget} from "./gui/widgets.js";
import {withValues, toUniformValue} from "./shaderData/knobs.js";
import {cameraKnobs, renderKnobs, scratchKnobs, debugKnobs} from "./shaderData/engineKnobs.js";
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
        scratch: withValues(scratchKnobs, uiParams),
        debug:   withValues(debugKnobs,   uiParams),
        scene:   pathtracer.settings.params ?? [],
    };

    //what every knob is at right now. this is what gets saved
    const values = {};
    for(let k of [...knobs.camera, ...knobs.render, ...knobs.scratch, ...knobs.debug, ...knobs.scene]){
        values[k.name] = k.value;
    }

    //what a widget calls when its knob changes: record the value, send it
    //to the shader, and start the render over
    const wire = (knob) => (value) => {
        //(nothing changes during a big render)
        if(pathtracer.rendering) return;
        values[knob.name] = value;
        //exposure belongs to the display shader: no need to start over
        if(knob.pass === 'display'){
            pathtracer.display.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
            return;
        }
        pathtracer.tracer.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
        pathtracer.reset();
    };

    //what every tab is handed
    const ui = {pathtracer, knobs, values, wire};

    const panel = new Panel();

    //the Stop button of a big render. it sits on the panel itself, not in
    //a tab, so it still works while the tabs are locked
    const stopBtn = button('Stop Render', () => pathtracer.bigRender.stop());
    stopBtn.classList.add('gui-stop');
    panel.panel.append(stopBtn);

    //the tabs. three of them have a readout, and give back how to update it
    sceneTab(panel.tab('Scene'), ui);
    const refreshPose    = cameraTab(panel.tab('Camera'), ui);
    debugTab(panel.tab('Debug'), ui);
    const refreshSamples = renderTab(panel.tab('Render'), ui);
    const refreshHd      = exportTab(panel.tab('Export'), ui);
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
// Scene: the scene's knobs, and the scratch dials
//-------------------------------------------------

function sceneTab(tab, {knobs, wire}){
    for(let k of [...knobs.scene, ...knobs.scratch]) tab.append(control(k, wire(k)));
}


//-------------------------------------------------
// Camera: the lens, focus peaking, flying, and where the camera is
//-------------------------------------------------

function cameraTab(tab, {pathtracer, knobs, values, wire}){

    //a pinhole has no lens: its aperture and focus distance mean nothing, so
    //they grey out while it is chosen
    const rows = {};
    const lensState = () => {
        for(const name of ['aperture', 'focalLength']) setEnabled(rows[name], values.lens !== 'pinhole');
    };
    for(let k of knobs.camera){
        const onChange = (k.name === 'lens') ? (v) => { wire(k)(v); lensState(); } : wire(k);
        rows[k.name] = control(k, onChange);
        tab.append(rows[k.name]);
    }
    lensState();

    //focus peaking: a debug view (uDebugMode 8) that colors what is in
    //focus. it sits here with the lens it is for
    const focusBandKnob = knobs.debug.find((k) => k.name === 'dbgFocusBand');
    tab.append(section('Focus Aid'));
    tab.append(toggle({label: 'Focus Peaking', value: values.uDebugMode === 8}, (on) => {
        if(pathtracer.rendering) return;
        let v = on ? 8 : 0;
        values.uDebugMode = v;
        pathtracer.tracer.updateUniforms({ uDebugMode: v });
        pathtracer.reset();
    }));
    tab.append(control(focusBandKnob, wire(focusBandKnob)));

    //how fast the keys fly the camera (not saved)
    tab.append(section('Fly'));
    tab.append(control({label: 'Speed', type: 'float', min: 0.1, max: 10, step: 0.1, value: pathtracer.controls.speed},
        (v) => { pathtracer.controls.speed = v; }));
    tab.append(toggle({label: 'Mouse Orbit', value: pathtracer.orbitEnabled},
        (on) => { pathtracer.orbitEnabled = on; }));

    //where the camera is
    tab.append(section('Pose'));
    const pose = el('div', 'gui-pose');
    tab.append(pose);

    //back to where the scene's settings put it
    const home = pathtracer.settings.location;
    tab.append(button('Reset Camera', () => {
        pathtracer.controls.position.set(home.position[0], home.position[1], home.position[2]);
        pathtracer.controls.facing.set(
            home.facing[0], home.facing[1], home.facing[2],
            home.facing[3], home.facing[4], home.facing[5],
            home.facing[6], home.facing[7], home.facing[8]
        ).orthonormalize();
        pathtracer.tracer.updateUniforms({
            location: pathtracer.controls.position,
            facing:   pathtracer.controls.facing,
        });
        pathtracer.reset();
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
        let p = pathtracer.controls.position;
        pose.textContent = `x ${p.x.toFixed(2)}   y ${p.y.toFixed(2)}   z ${p.z.toFixed(2)}`;
    };
}


//-------------------------------------------------
// Debug: the debug views (glsl/tracer/trace/debugPass.glsl)
//-------------------------------------------------

//(focus peaking, view 8, is on the Camera tab)
const DEBUG_VIEWS = [
    ['Off (path trace)', 0],
    ['Lit Preview',      7],
    ['Albedo',           6],
    ['Normals',          1],
    ['Depth',            4],
    ['Cost Heatmap',     2],
    ['DE Quality',       3],
    ['Overstep',         5],
    ['Bound Shells',     9],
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

    //trace at quarter scale while the camera moves. off unless the scene's
    //settings turn it on; Save to Scene records it
    tab.append(toggle({label: 'Fast Preview While Moving', value: pathtracer.previewWhileMoving},
        (on) => { pathtracer.previewWhileMoving = on; }));

    //the canvas's shape. starts at the scene's settings.aspect
    tab.append(select('Aspect', ASPECTS, pathtracer.aspect,
        (aspect) => pathtracer.setAspect(aspect)));

    //samples so far, pause, an optional stopping point, start over
    tab.append(section('Samples'));
    const spp = el('div', 'gui-pose');
    tab.append(spp);
    const pauseBtn = button('Pause', () => { pathtracer.paused = !pathtracer.paused; });
    tab.append(pauseBtn);
    tab.append(numberField('Stop At (spp, 0 = never)', pathtracer.stopAt,
        (v) => { pathtracer.stopAt = Math.max(0, Math.round(v)); }));
    tab.append(button('Reset Samples', () => pathtracer.reset()));

    return () => {
        let n = Math.floor(pathtracer.frameCount);
        let state = pathtracer.paused ? ' · paused'
                  : pathtracer.holding ? ' · done'
                  : '';
        spp.textContent = `${n} spp${state}`;
        pauseBtn.textContent = pathtracer.paused ? 'Resume' : 'Pause';
    };
}


//-------------------------------------------------
// Export: saving the image, the settings, and a big render
//-------------------------------------------------

// seconds as a short duration: "42s", "3m 12s", "1h 05m"
function fmtDuration(secs){
    secs = Math.max(0, Math.round(secs));
    if(secs < 60)   return `${secs}s`;
    if(secs < 3600) return `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s`;
    return `${Math.floor(secs / 3600)}h ${String(Math.floor(secs / 60) % 60).padStart(2, '0')}m`;
}

function exportTab(tab, {pathtracer, values}){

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

    //save the image every so many samples
    tab.append(section('Auto Save'));
    tab.append(toggle({label: 'Auto Save', value: false},
        (on) => { pathtracer.autoSave = on; }));
    tab.append(numberField('Every (spp)', pathtracer.autoSaveSPP,
        (v) => { pathtracer.autoSaveSPP = v; }));

    //HD render: one image larger than the window (js/BigRender.js). you set
    //ONE dimension; the other follows the shape of the current view, so the
    //output matches whatever you have framed on screen.
    tab.append(section('HD Render'));
    let hd = { fix: 'w', size: window.innerWidth * 2, spp: 1000 };
    const big = pathtracer.bigRender;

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
    tab.append(numberField('Samples', hd.spp, (v) => hd.spp = v));
    tab.append(button('Start HD Render', () => {
        let s = fullSize();
        big.start(s.w, s.h, hd.spp);
    }));

    //the size it will render at, or how far along it is
    const hdInfo = el('div', 'gui-pose');
    tab.append(hdInfo);

    return () => {
        let progress = big.progress();
        if(progress){
            let eta = progress.eta === null ? '' : ` · ${fmtDuration(progress.eta)} left`;
            hdInfo.textContent = `${big.job.w}×${big.job.h} · ${progress.done}/${progress.total} spp${eta}`;
        } else {
            let want = fullSize();
            let s = big.size(want.w, want.h);
            hdInfo.textContent = `${s.w}×${s.h}` + (s.clamped ? ` (the largest this graphics card allows)` : '');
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

// the same keys as js/KeyControls.js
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
    ['drag',   'orbit the view'],
    ['pinch',  'zoom in / out'],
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
