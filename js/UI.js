import {View, Quantity} from "./views.js";
import Panel from "./gui/Panel.js";
import {icon} from "./gui/icons.js";
import {fitAspect, isTypingTarget} from "./browser.js";
import {el, control, toggle, button, numberField, select, section} from "./gui/widgets.js";
import {toUniformValue, uniformName} from "./shaderData/knobs.js";
import {cameraText, sceneName, saveToScene, downloadSettings} from "./saveSettings.js";


//-------------------------------------------------
// THE PANEL
//-------------------------------------------------
// buildPanel makes the panel: four tabs and Help, each built by its own function below.


function buildPanel(pathtracer, knobs, meter, files){

    //X saves an image, P pauses and resumes (not while typing in a field)
    window.addEventListener('keydown', (e) => {
        if(e.repeat || e.metaKey || e.ctrlKey || isTypingTarget(document.activeElement)) return;
        if(e.key === 'x' || e.key === 'X') pathtracer.saveImage();
        if(e.key === 'p' || e.key === 'P') pathtracer.togglePause();
    });

    // Focus peaking is also available next to the lens controls.
    let previousView = View.RENDER;
    function selectView(view){
        if(pathtracer.selectedView !== View.FOCUS) previousView = pathtracer.selectedView;
        pathtracer.selectedView = view;
    }
    const peaking = toggle({label: 'Focus Peaking', value: pathtracer.selectedView === View.FOCUS},
        on => selectView(on ? View.FOCUS : previousView));

    //what a widget calls when its knob changes: record the value, send it
    //to the shader, and start the render over
    const wire = (knob, view) => (value) => {
        // Display and diagnostic controls leave the light samples intact.
        if(pathtracer.rendering && knob.pass !== 'display' && !view) return;
        knob.value = value;
        if(knob.pass === 'display'){
            pathtracer.display.updateUniforms({ [uniformName(knob)]: toUniformValue(knob, value) });
            return;
        }
        pathtracer.tracer.updateUniforms({ [uniformName(knob)]: toUniformValue(knob, value) });
        if(view){
            if(pathtracer.preview.view === view) pathtracer.preview.dirty = true;
        }
        else pathtracer.reset();
    };

    const title = sceneName() ?? document.title.split(' · ').pop();
    const name = title.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const panel = new Panel(name[0].toUpperCase() + name.slice(1), meter, files);
    const ui = {pathtracer, knobs, wire, selectView};
    const scene = panel.tab('Scene');
    const camera = panel.tab('Camera');
    const views = panel.tab('Views');
    const renderIndex = panel.tabs.length;
    const render = panel.tab('Render');
    sceneTab(scene, ui);
    const updatePose = cameraTab(camera, ui, peaking);
    const updateViews = viewsTab(views, ui, peaking);
    const settings = renderTab(render, ui);
    helpTab(panel.tab('Help'));
    if(panel.activeTab >= panel.tabs.length) panel.show(renderIndex);
    const updateFooter = renderControls(panel, ui, settings);

    let locked;
    return () => {
        if(locked !== pathtracer.rendering){
            locked = pathtracer.rendering;
            for(const {body, btn} of panel.tabs){
                if(body === scene || body === camera) btn.disabled = locked;
            }
            if(locked && views.hidden) panel.show(renderIndex);
        }
        updateFooter();
        if(!panel.open) return;
        updateViews();
        updatePose();
    };
}

function text(node, value){
    if(node.textContent !== value) node.textContent = value;
}

function dimensions({x,y}){ return x + ' × ' + y; }

// The footer acts on the settings in Render from any tab.
function renderControls(panel, {pathtracer: pt, knobs, wire}, settings){
    const exposure = knobs.camera.find(k => k.name === 'exposure');
    const exposureRow = control(exposure, wire(exposure));
    const info = el('div', 'gui-note');
    const actions = el('div', 'gui-actions');
    const pause = button('', () => pt.togglePause());
    const save = button('Save', () => pt.saveImage());
    save.setAttribute('aria-label', 'Save Image');
    save.prepend(icon('save'));
    save.title = 'Save Image (X)';
    const lock = button('', () => {
        if(pt.rendering) pt.returnToLive();
        else pt.startRender(settings.size());
    });
    lock.classList.add('gui-render');
    const d = pt.denoiser;
    const request = button('Denoise', () => {
        if(d.busy) d.cancel();
        else pt.denoise(settings.highQuality);
    });
    request.classList.add('gui-denoise');
    const comparison = el('div', 'gui-views');
    const raw = button('', () => pt.preferDenoised = false);
    const filtered = button('', () => pt.preferDenoised = true);
    raw.setAttribute('aria-label', 'Display Render');
    filtered.setAttribute('aria-label', 'Display Denoised');
    comparison.append(raw, filtered);
    actions.append(pause, request, save);
    info.setAttribute('role', 'status');
    panel.footer.append(comparison, exposureRow, info, actions, lock);

    let paused;
    return () => {
        const {rendering, render, display, selectedView} = pt;
        const size = rendering ? pt.tracer.res : settings.size();
        const fresh = !pt.matchesFilm(size);
        settings.update(size, fresh);

        if(paused !== pt.paused){
            paused = pt.paused;
            const label = paused ? 'Resume' : 'Pause';
            pause.replaceChildren(icon(paused ? 'play' : 'pause'), label);
            pause.title = label + ' (P)';
            panel.el.classList.toggle('paused', paused);
        }
        pause.disabled = d.busy;
        lock.disabled = d.busy || pt.resetPending || !!pt.pendingSize || pt.gl.isContextLost();
        lock.classList.toggle('gui-primary', !rendering);
        save.classList.toggle('gui-primary', rendering);
        save.disabled = !display.source?.samples || pt.gl.isContextLost();

        const recorded = display.source?.view ?? selectedView;
        const label = display.denoised ? 'Denoised' : recorded.label;
        let samples = label + ' · ' + (display.samples ?? 0) + ' spp';
        if(pt.guides.get(recorded)) samples += ' · Render ' + render.samples;
        text(panel.samples, samples);
        exposureRow.hidden = recorded.quantity !== Quantity.LIGHT;
        comparison.hidden = !d.result || selectedView !== View.RENDER;
        if(!comparison.hidden){
            raw.setAttribute('aria-pressed', !pt.preferDenoised);
            filtered.setAttribute('aria-pressed', pt.preferDenoised);
            text(raw, 'Render · ' + render.samples);
            text(filtered, 'Denoised · ' + d.result.samples);
        }

        request.hidden = !navigator.gpu || (selectedView !== View.RENDER && !d.busy);
        text(request, d.busy ? 'Cancel' : 'Denoise');
        request.disabled = d.busy ? !!d.job?.controller.signal.aborted : !pt.canDenoise;
        let message = '';
        if(rendering){
            const reset = !pt.matchesFilm(fitAspect(pt.aspect));
            text(lock, reset ? 'Return to Live · resets image' : 'Return to Live');
            message = 'Locked · ' + dimensions(size);
            const next = pt.nextCheckpoint(render.samples);
            if(!paused && pt.samplesPerSec && Number.isFinite(next)){
                message += ' · ' + fmtDuration((next - render.samples)/pt.samplesPerSec)
                    + (next === pt.stopAt ? ' to stop' : ' to save');
            }
        } else {
            const action = fresh ? 'Start New Render' : render.samples ? 'Continue Render' : 'Render';
            text(lock, action + ' · ' + dimensions(size));
        }
        if(d.pending) message = 'Guides · ' + pt.guides.samples + ' / ' + pt.guides.target + ' spp · Render paused';
        else if(d.job) message = d.job.status + ' · from ' + render.samples + ' spp';
        else if(d.error) message = d.error;
        else if(pt.resetPending || pt.pendingSize) message = 'Resume to apply changes.';
        else if(paused && selectedView !== recorded) message = 'Resume to switch to ' + selectedView.label + '.';
        info.hidden = !message;
        text(info, message);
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

function sceneTab(tab, {pathtracer, knobs, wire}){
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
    tab.append(section('Sky'));
    for(const k of knobs.render.filter(k => k.name.startsWith('sky'))) tab.append(control(k, wire(k)));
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

    // Focus peaking marks the sharp regions of the image.
    const focusBandKnob = knobs.debug.find((k) => k.name === 'dbgFocusBand');
    tab.append(section('Focus Aid'), peaking);
    tab.append(control(focusBandKnob, wire(focusBandKnob, View.FOCUS)));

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
    const level = button('Level Camera', () => {
        pathtracer.controls.level();
        pathtracer.reset();
    });
    const reset = button('Reset Camera', () => {
        pathtracer.controls.reset();
        pathtracer.reset();
    });
    tools.append(level, reset);

    //copy the camera's position and facing, to paste into a settings.js
    const copyBtn = button('Copy Pose', () => {
        navigator.clipboard.writeText(cameraText(pathtracer.controls.pose())).then(
            () => flash(copyBtn, 'Copied!'),
            () => flash(copyBtn, 'Copy failed'),
        );
    });
    copyBtn.dataset.label = 'Copy Pose';
    tab.append(copyBtn);

    return () => {
        if(tab.hidden) return;
        level.disabled = reset.disabled = pathtracer.paused;
        let p = pathtracer.camera.position;
        pose.textContent = `x ${p.x.toFixed(2)}   y ${p.y.toFixed(2)}   z ${p.z.toFixed(2)}`;
    };
}


//-------------------------------------------------
// Views
//-------------------------------------------------

function viewsTab(tab, {pathtracer: pt, knobs, wire, selectView}, peaking){
    const choices = new Map();
    const note = el('p', 'gui-note');
    const heat = knobs.debug.find(k => k.name === 'dbgHeatScale');
    const scale = control(heat, wire(heat, View.HEATMAP));

    function group(title, views, columns = 2){
        const grid = el('div', 'gui-views');
        for(const [view, description, label] of views){
            const btn = button(label ?? view.label, () => selectView(view));
            btn.setAttribute('aria-label', view.label);
            choices.set(view, {btn, description});
            grid.append(btn);
        }
        if(columns === 3) grid.classList.add('surface-choices');
        tab.append(section(title), grid);
    }

    group('Light', [
        [View.RENDER, 'Trace light paths. Choose a temporary navigation view below.'],
    ]);
    tab.append(select('While moving', [
        ['Keep rendering', null],
        ['Lit Preview', View.PREVIEW],
        ['Optical Preview', View.OPTICAL_PREVIEW],
    ], pt.motionView, view => pt.setMotionView(view)));
    group('First surface', [
        [View.PREVIEW, 'Shade the first surface with a simple light.', 'Preview'],
        [View.ALBEDO,  'Surface tint before lighting. Clear glass shows white.'],
        [View.NORMALS, 'World-space normals. Red, green and blue show x, y and z.'],
    ], 3);
    group('Through optics', [
        [View.OPTICAL_PREVIEW, 'Light the surface seen through glass or in a mirror. Each sample follows one possible ray.', 'Preview'],
        [View.VISIBLE_ALBEDO,  'Surface color tinted by the glass and mirrors along the ray.', 'Albedo'],
        [View.VISIBLE_NORMALS, 'Average the world-space normals of the surfaces you see.', 'Normals'],
    ], 3);
    group('Diagnostics', [
        [View.HEATMAP,    'Brighter pixels took more steps. Magenta marks rays that ran out of steps.'],
        [View.DE_QUALITY, 'Green marks a distance gradient near one. Red shows where it deviates.'],
        [View.FOCUS,      'Cyan marks sharp focus. Adjust the focus band in Camera.'],
    ]);
    tab.append(scale, note);

    let selected;
    return () => {
        if(selected === pt.selectedView) return;
        selected = pt.selectedView;
        for(const [view, {btn}] of choices) btn.setAttribute('aria-pressed', view === selected);
        note.textContent = choices.get(selected).description;
        peaking.set(selected === View.FOCUS);
        scale.hidden = selected !== View.HEATMAP;
    };
}


//-------------------------------------------------
// Render: quality, the size and shape of the view, and the samples
//-------------------------------------------------

// the shapes the canvas can take: [label, width/height]. null = fill the window
const ASPECTS = [
    ['Fill',        null],
    ['1:1',         1],
    ['4:3',         4/3],
    ['3:4',         3/4],
    ['3:2',         3/2],
    ['2:3',         2/3],
    ['16:9',        16/9],
    ['9:16',        9/16],
    ['√2',          Math.SQRT2],
    ['portrait √2', 1/Math.SQRT2],
];

function renderTab(tab, {pathtracer: pt, knobs, wire}){
    let resolution = 'live';
    let pixels = 3840;
    const setup = el('div', 'render-setup');
    const aspect = [...ASPECTS];
    if(!aspect.some(([,v]) => v === pt.aspect)) aspect.push(['Scene', pt.aspect]);
    const length = numberField('Pixels', pixels, v => pixels = v, 1);
    const mode = select('Resolution', [], resolution, value => resolution = value, 'live');
    let liveSize, liveAspect;
    function updateResolutions(){
        liveSize = pt.tracer.res;
        liveAspect = pt.aspect;
        const longest = Math.max(liveSize.x, liveSize.y);
        const choices = [[dimensions(liveSize), 'live']];
        for(const edge of [1024, 1280, 1920, 2560, 3840, 4096, 5120, 6000, 7680]){
            if(edge > longest && edge <= pt.maxTextureSize) choices.push([dimensions(pt.renderSize(edge)), edge]);
        }
        choices.push(['Custom width', 'width'], ['Custom height', 'height']);
        if(typeof resolution === 'number' && resolution <= longest) resolution = 'live';
        mode.setOptions(choices, resolution);
    }
    updateResolutions();
    const summary = el('p', 'gui-note');
    setup.append(section('Framing and resolution'),
        select('Aspect', aspect, pt.aspect, value => pt.setAspect(value)),
        mode, length, summary, section('Sampling'));
    for(const k of knobs.render.filter(k => !k.name.startsWith('sky'))) setup.append(control(k, wire(k)));
    tab.append(setup);

    const filtering = el('div', 'render-filter');
    let highQuality = false;
    if(navigator.gpu){
        filtering.append(section('Denoising'),
            select('Denoise quality', [['Standard',false], ['High',true]], false, v => highQuality = v),
            select('Minimum guide spp', [8,16,32,64,128,256].map(n => [String(n),n]), pt.guides.target, n => pt.guides.setTarget(n)));
        tab.append(filtering);
    }
    tab.append(section('Auto save Render · 0 disables'),
        numberField('Save Every (spp)', pt.saveEvery, v => pt.saveEvery = v),
        numberField('Stop At (spp)', pt.stopAt, v => pt.stopAt = v));

    return {
        size(){
            if(liveSize !== pt.tracer.res || liveAspect !== pt.aspect) updateResolutions();
            return pt.renderSize(resolution, pixels);
        },
        get highQuality(){ return highQuality; },
        update(size, fresh){
            setup.hidden = pt.rendering;
            filtering.inert = pt.denoiser.busy;
            if(pt.rendering) return;
            length.hidden = resolution !== 'width' && resolution !== 'height';
            const note = [];
            if(!length.hidden) note.push(dimensions(size));
            if(size.clamped) note.push('GPU limit');
            if(size.minimum) note.push('Window minimum');
            if(fresh) note.push('Starts at 0 spp');
            else if(pt.render.samples) note.push('Keeps ' + pt.render.samples + ' spp');
            summary.hidden = !note.length;
            text(summary, note.join(' · '));
        },
    };
}


// seconds as a short duration: "42s", "3m 12s", "1h 05m"
function fmtDuration(secs){
    secs = Math.max(0, Math.round(secs));
    if(secs < 60)   return `${secs}s`;
    if(secs < 3600) return `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s`;
    return `${Math.floor(secs / 3600)}h ${String(Math.floor(secs / 60) % 60).padStart(2, '0')}m`;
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
