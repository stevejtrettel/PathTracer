import Panel from "./gui/Panel.js";
import {icon} from "./gui/icons.js";
import {isTypingTarget} from "./browser.js";
import {el, control, toggle, button, numberField, select, section} from "./gui/widgets.js";
import {toUniformValue} from "./shaderData/knobs.js";
import {cameraText, sceneName, saveToScene, downloadSettings} from "./saveSettings.js";


//-------------------------------------------------
// THE PANEL
//-------------------------------------------------
// buildPanel makes the panel: six tabs, each built by its own function below.


function buildPanel(pathtracer, knobs, meter){

    //X saves an image, P pauses and resumes (not while typing in a field)
    window.addEventListener('keydown', (e) => {
        if(e.repeat || e.metaKey || e.ctrlKey || isTypingTarget(document.activeElement)) return;
        if(e.key === 'x' || e.key === 'X') pathtracer.saveImage();
        if(e.key === 'p' || e.key === 'P') pathtracer.paused = !pathtracer.paused;
    });

    //The debug menu and camera's focus aid both set the same uniform.
    const mode = knobs.debug.find(k => k.name === 'uDebugMode');
    const debugMenu = select('View', DEBUG_VIEWS, mode.value, wireMode);
    const debugNote = el('p', 'gui-note', DEBUG_VIEWS[mode.value]?.[2]);
    const peaking = toggle({label: 'Focus Peaking', value: mode.value === 5},
        on => wireMode(on ? 5 : 0));

    function wireMode(value){
        wire(mode)(value);
        debugMenu.set(value);
        debugNote.textContent = DEBUG_VIEWS[value][2];
        peaking.set(value === 5);
    }

    //what a widget calls when its knob changes: record the value, send it
    //to the shader, and start the render over
    const wire = (knob) => (value) => {
        //display-pass knobs (exposure) stay live even in HD mode; everything else locks
        if(pathtracer.rendering && knob.pass !== 'display') return;
        knob.value = value;
        if(knob.pass === 'display'){
            pathtracer.display.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
            return;
        }
        pathtracer.tracer.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
        pathtracer.reset();
    };

    const title = sceneName() ?? document.title.split(' · ').pop();
    const name = title.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const panel = new Panel(name[0].toUpperCase() + name.slice(1), meter);
    const ui = {pathtracer, knobs, wire};
    sceneTab(panel.tab('Scene'), ui);
    const updatePose = cameraTab(panel.tab('Camera'), ui, peaking);
    debugTab(panel.tab('Debug'), ui, debugMenu, debugNote);
    renderTab(panel.tab('Render'), ui);
    const updateSize = exportTab(panel.tab('Export'), ui);
    helpTab(panel.tab('Help'));
    const updateFooter = renderControls(panel, ui);

    //createScene calls this after drawing, on the same animation loop.
    return () => {
        updateFooter();
        if(!panel.open || pathtracer.rendering) return;
        updatePose();
        updateSize();
    };
}

//Exposure and the image controls work in every tab, even during HD renders.
function renderControls(panel, {pathtracer: pt, knobs, wire}){
    const exposure = knobs.camera.find(k => k.name === 'exposure');
    const hdStatus = el('div', 'gui-pose');
    const actions = el('div', 'gui-actions');
    const pause = button('', () => { pt.paused = !pt.paused; });
    const reset = button('', () => pt.reset());
    reset.append(icon('reset'));
    reset.classList.add('gui-reset');
    reset.title = 'Reset Samples';
    reset.setAttribute('aria-label', reset.title);
    const save = button('Save Image', () => pt.saveImage());
    save.prepend(icon('save'));
    save.classList.add('gui-primary');
    save.title = 'Save Image (X)';
    const exit = button('Exit HD Render', () => pt.exitHD());
    actions.append(pause, reset, save);
    panel.footer.append(hdStatus, control(exposure, wire(exposure)), actions, exit);

    let paused, rendering;
    return () => {
        if(paused !== pt.paused){
            paused = pt.paused;
            const label = paused ? 'Resume' : 'Pause';
            pause.replaceChildren(icon(paused ? 'play' : 'pause'), label);
            pause.title = label + ' (P)';
            panel.el.classList.toggle('paused', paused);
        }
        const hd = pt.hdProgress();
        if(rendering !== pt.rendering){
            rendering = pt.rendering;
            panel.el.classList.toggle('rendering', rendering);
            exit.hidden = hdStatus.hidden = !rendering;
            reset.hidden = rendering;
        }
        const samples = (hd ? 'HD · ' : '') + pt.frameCount + ' spp';
        if(panel.samples.textContent !== samples) panel.samples.textContent = samples;
        if(hd){
            let text = `HD Render · ${hd.w} × ${hd.h}`;
            if(!paused && hd.eta !== null) text += ` · ${fmtDuration(hd.eta)} to ${pt.stopAt ? 'stop' : 'save'}`;
            hdStatus.textContent = text;
        }
    };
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
    if(!knobs.scene.length) tab.append(el('p', 'gui-note', 'This scene has no adjustable parameters.'));
    const groups = new Map();
    const roomOnly = knobs.scene.every(k => k.group === 'Room');
    for(const k of knobs.scene){
        if(k.group === 'scene'){
            tab.append(control(k, wire(k)));
            continue;
        }
        if(!groups.has(k.group)){
            const group = el('details', 'gui-group');
            group.open = k.group !== 'Room' || roomOnly;
            group.append(el('summary', 'gui-section', k.group));
            groups.set(k.group, group);
            tab.append(group);
        }
        groups.get(k.group).append(control(k, wire(k)));
    }
}


//-------------------------------------------------
// Camera: the lens, focus peaking, flying, and where the camera is
//-------------------------------------------------

function cameraTab(tab, {pathtracer, knobs, wire}, peaking){

    for(const k of knobs.camera){
        if(k.name === 'exposure') continue;
        const row = control(k, wire(k));
        tab.append(row);
        //Alt-click or double-click focuses the camera at the picked point.
        if(k.name === 'focalLength'){
            pathtracer.controls.onFocus = dist => {
                row.change(Math.min(k.max, Math.max(k.min, Math.round(dist * 100) / 100)));
            };
        }
    }

    //focus peaking: a debug view (uDebugMode 5) that colors what is in
    //focus. it sits here with the lens it is for
    const focusBandKnob = knobs.debug.find((k) => k.name === 'dbgFocusBand');
    tab.append(section('Focus Aid'), peaking);
    tab.append(control(focusBandKnob, wire(focusBandKnob)));

    //how fast the keys fly the camera (not saved)
    tab.append(section('Navigation'));
    tab.append(control({label: 'Speed', type: 'float', min: 0.1, max: 10, step: 0.1, value: pathtracer.controls.speed},
        (v) => { pathtracer.controls.speed = v; }));
    tab.append(toggle({label: 'Mouse Controls', value: pathtracer.controls.mouseEnabled},
        (on) => { pathtracer.controls.mouseEnabled = on; }));

    //where the camera is
    tab.append(section('Pose'));
    const pose = el('div', 'gui-pose');
    tab.append(pose);

    //level the horizon (zero roll), or return to the scene's saved pose
    const tools = el('div', 'gui-actions');
    tab.append(tools);
    tools.append(button('Level Camera', () => {
        pathtracer.controls.level();
        pathtracer.reset();
    }));
    tools.append(button('Reset Camera', () => {
        pathtracer.controls.reset();
        pathtracer.reset();
    }));

    //copy the camera's position and facing, to paste into a settings.js
    const copyBtn = button('Copy Pose', () => {
        navigator.clipboard.writeText(cameraText(pathtracer.camera.pose())).then(
            () => flash(copyBtn, 'Copied!'),
            () => flash(copyBtn, 'Copy failed'),
        );
    });
    copyBtn.dataset.label = 'Copy Pose';
    tab.append(copyBtn);

    return () => {
        if(tab.hidden) return;
        let p = pathtracer.camera.position;
        pose.textContent = `x ${p.x.toFixed(2)}   y ${p.y.toFixed(2)}   z ${p.z.toFixed(2)}`;
    };
}


//-------------------------------------------------
// Debug: the debug views (glsl/tracer/trace/debugPass.glsl)
//-------------------------------------------------

//Focus peaking can also be switched on at the lens controls.
const DEBUG_VIEWS = [
    ['Off (path trace)', 0, 'Trace light paths and average the samples over time.'],
    ['Lit Preview',      1, 'Inspect the first surface hit without waiting for light to bounce.'],
    ['Normals',          2, 'Red, green and blue show the x, y and z components of the surface normal.'],
    ['Cost Heatmap',     3, 'Brighter pixels took more steps. Magenta marks rays that ran out of steps.'],
    ['DE Quality',       4, 'Green marks a distance gradient near one. Red shows where it deviates.'],
    ['Focus Peaking',    5, 'Cyan marks sharp focus. Adjust the focus band in Camera.'],
];

function debugTab(tab, {knobs, wire}, debugMenu, debugNote){
    const scaleKnob = knobs.debug.find(k => k.name === 'dbgHeatScale');
    tab.append(debugMenu, debugNote, section('Cost heatmap'));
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
    for(const k of knobs.render) tab.append(control(k, wire(k)));
    tab.append(section('Viewport'));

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

}


//-------------------------------------------------
// Export: checkpoints, HD mode and scene settings
//-------------------------------------------------

// seconds as a short duration: "42s", "3m 12s", "1h 05m"
function fmtDuration(secs){
    secs = Math.max(0, Math.round(secs));
    if(secs < 60)   return `${secs}s`;
    if(secs < 3600) return `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s`;
    return `${Math.floor(secs / 3600)}h ${String(Math.floor(secs / 60) % 60).padStart(2, '0')}m`;
}

function exportTab(tab, {pathtracer, knobs}){
    tab.append(section('Scene settings'));
    //Save to Scene writes settings.js through the dev server, so it is
    //only there in development. Download Settings works anywhere.
    if(import.meta.env.DEV){
        const saveBtn = button('Save to Scene', () => {
            saveToScene(pathtracer, knobs).then((how) => flash(saveBtn, how));
        });
        saveBtn.dataset.label = 'Save to Scene';
        tab.append(saveBtn);
    }
    tab.append(button('Download Settings', () => downloadSettings(pathtracer, knobs)));

    //auto-save checkpoints and optional stop — work identically in live and HD mode
    tab.append(section('Auto save · 0 disables'));
    tab.append(numberField('Save Every (spp)', pathtracer.saveEvery,
        (v) => { pathtracer.saveEvery = v; }));
    tab.append(numberField('Stop At (spp)', pathtracer.stopAt,
        (v) => { pathtracer.stopAt = v; }));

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

    tab.append(select('Fixed side', [['Width', 'w'], ['Height', 'h']], hd.fix, side => hd.fix = side));
    tab.append(numberField('Pixels', hd.size, v => hd.size = v, 1));
    tab.append(button('Start HD Render', () => {
        let s = fullSize();
        pathtracer.startHD(s.w, s.h);
    }));

    const hdInfo = el('div', 'gui-pose');
    tab.append(hdInfo);

    return () => {
        if(tab.hidden) return;
        const want = fullSize();
        const s = pathtracer.hdSize(want.w, want.h);
        hdInfo.textContent = `${s.w} × ${s.h} px` + (s.clamped ? ' (GPU limit)' : '');
    };
}


//-------------------------------------------------
// Help: what the keys and the mouse do
//-------------------------------------------------

const PANEL_KEYS = [
    ['H',      'expand / collapse panel'],
    ['Shift H', 'hide / restore all controls'],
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
