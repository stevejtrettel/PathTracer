import Panel from "./gui/Panel.js";
import {el, control, toggle, button, numberField, select, section, setEnabled, isTypingTarget} from "./gui/widgets.js";
import {serializeValues, serializeUiParams, withValues, toUniformValue} from "./shaderData/knobs.js";
import {cameraKnobs, renderKnobs, scratchKnobs, debugKnobs, engineKnobs} from "./shaderData/engineKnobs.js";


// the camera keys, for the Help tab (the same keys as js/KeyControls.js)
const KEYBINDINGS = [
    ['↑ / ↓',      'move forward / back'],
    ['← / →',      'move left / right'],
    ["' / /",      'move up / down'],
    ['W / S',      'pitch up / down'],
    ['A / D',      'yaw left / right'],
    ['Q / E',      'roll'],
    ['Shift',      'hold to move faster'],
];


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

// seconds as a short duration: "42s", "3m 12s", "1h 05m"
function fmtDuration(secs){
    secs = Math.max(0, Math.round(secs));
    if(secs < 60)   return `${secs}s`;
    if(secs < 3600) return `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, '0')}s`;
    return `${Math.floor(secs / 3600)}h ${String(Math.floor(secs / 60) % 60).padStart(2, '0')}m`;
}

class UI{
    constructor(pathtracer){

        //X saves an image, P pauses and resumes (not while typing in a field)
        window.addEventListener('keydown', (e) => {
            if(e.repeat || isTypingTarget(document.activeElement)) return;
            if(e.key === 'x' || e.key === 'X') pathtracer.saveImage();
            if(e.key === 'p' || e.key === 'P') pathtracer.paused = !pathtracer.paused;
        });

        //the engine's knobs, with this scene's values
        const uiParams    = pathtracer.settings.uiParams;
        const camKnobs    = withValues(cameraKnobs,  uiParams);
        const renKnobs    = withValues(renderKnobs,  uiParams);
        const scrKnobs    = withValues(scratchKnobs, uiParams);
        const dbgKnobs    = withValues(debugKnobs,   uiParams);
        const sceneParams = pathtracer.settings.params ?? [];

        //what every knob is at right now, kept up to date by wire() below.
        //this is what gets saved
        this.values = {};
        for(let k of [...camKnobs, ...renKnobs, ...scrKnobs, ...dbgKnobs, ...sceneParams]){
            this.values[k.name] = k.value;
        }

        //what a widget calls when its knob changes: record the value, send it
        //to the shader, and start the render over
        const wire = (knob) => (value) => {
            //(nothing changes during a big render)
            if(pathtracer.rendering) return;
            this.values[knob.name] = value;
            //exposure belongs to the display shader: no need to start over
            if(knob.pass === 'display'){
                pathtracer.display.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
                return;
            }
            pathtracer.tracer.updateUniforms({ [knob.name]: toUniformValue(knob, value) });
            pathtracer.reset();
        };

        //Save to Scene writes settings.js through the dev server, so it is
        //only there in development. Download Settings works anywhere.
        const saveButtons = (tabBody) => {
            if(import.meta.env.DEV){
                const saveBtn = button('Save to Scene', () => this.saveToScene(pathtracer, sceneParams, saveBtn));
                saveBtn.dataset.label = 'Save to Scene';
                tabBody.append(saveBtn);
            }
            tabBody.append(button('Download Settings', () => this.downloadSettings(pathtracer, sceneParams)));
        };

        const panel = new Panel();

        //the Stop button of a big render. it sits on the panel itself, not in
        //a tab, so it still works while the tabs are locked
        const stopBtn = button('Stop Render', () => pathtracer.bigRender.stop());
        stopBtn.classList.add('gui-stop');
        panel.panel.append(stopBtn);

        //--- Scene: the scene's knobs + the scratch dials ---
        const scene = panel.tab('Scene');
        for(let k of [...sceneParams, ...scrKnobs]) scene.append(control(k, wire(k)));

        //--- Camera: the lens, the pose, reset ---
        const cam = panel.tab('Camera');
        //a pinhole has no lens: its aperture and focus distance mean nothing, so
        //they grey out while it is chosen
        const camRows = {};
        const lensState = () => {
            for(const name of ['aperture', 'focalLength']) setEnabled(camRows[name], this.values.lens !== 'pinhole');
        };
        for(let k of camKnobs){
            const onChange = (k.name === 'lens') ? (v) => { wire(k)(v); lensState(); } : wire(k);
            camRows[k.name] = control(k, onChange);
            cam.append(camRows[k.name]);
        }
        lensState();

        //focus peaking: a debug view (uDebugMode 8) that colors what is in
        //focus. it sits here with the lens it is for
        const focusBandKnob = dbgKnobs.find((k) => k.name === 'dbgFocusBand');
        cam.append(section('Focus Aid'));
        cam.append(toggle({label: 'Focus Peaking', value: this.values.uDebugMode === 8}, (on) => {
            if(pathtracer.rendering) return;
            let v = on ? 8 : 0;
            this.values.uDebugMode = v;
            pathtracer.tracer.updateUniforms({ uDebugMode: v });
            pathtracer.reset();
        }));
        cam.append(control(focusBandKnob, wire(focusBandKnob)));

        //how fast the keys fly the camera (not saved)
        cam.append(section('Fly'));
        cam.append(control({label: 'Speed', type: 'float', min: 0.1, max: 10, step: 0.1, value: pathtracer.controls.speed},
            (v) => { pathtracer.controls.speed = v; }));
        cam.append(toggle({label: 'Mouse Orbit', value: pathtracer.orbitEnabled},
            (on) => { pathtracer.orbitEnabled = on; }));

        cam.append(section('Pose'));
        const pose = el('div', 'gui-pose');
        cam.append(pose);
        const refreshPose = () => {
            let p = pathtracer.controls.position;
            pose.textContent = `x ${p.x.toFixed(2)}   y ${p.y.toFixed(2)}   z ${p.z.toFixed(2)}`;
        };

        const home = pathtracer.settings.location;
        cam.append(button('Reset Camera', () => {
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
                () => this.flash(copyBtn, 'Copied!'),
                () => this.flash(copyBtn, 'Copy failed'),
            );
        });
        copyBtn.dataset.label = 'Copy Pose';
        cam.append(copyBtn);

        //--- Debug: the debug views (glsl/tracer/trace/debugPass.glsl) ---
        const dbg = panel.tab('Debug');
        const modeKnob  = dbgKnobs.find((k) => k.name === 'uDebugMode');
        const scaleKnob = dbgKnobs.find((k) => k.name === 'dbgHeatScale');
        //(focus peaking, mode 8, is on the Camera tab)
        dbg.append(select('Mode', [
            ['Off (path trace)', 0],
            ['Lit Preview',      7],
            ['Albedo',           6],
            ['Normals',          1],
            ['Depth',            4],
            ['Cost Heatmap',     2],
            ['DE Quality',       3],
            ['Overstep',         5],
            ['Bound Shells',     9],
        ], this.values.uDebugMode, wire(modeKnob)));
        dbg.append(control(scaleKnob, wire(scaleKnob)));

        //--- Render ---
        const ren = panel.tab('Render');
        for(let k of renKnobs) ren.append(control(k, wire(k)));

        //how much of the canvas is traced. Half and Quarter trace fewer
        //pixels and stretch them up: blocky but fast
        ren.append(select('Scale', [['Full', 1], ['Half', 0.5], ['Quarter', 0.25]], 1,
            (scale) => pathtracer.setViewScale(scale)));

        //trace at quarter scale while the camera moves. off unless the scene's
        //settings turn it on; Save to Scene records it
        ren.append(toggle({label: 'Fast Preview While Moving', value: pathtracer.previewWhileMoving},
            (on) => { pathtracer.previewWhileMoving = on; }));

        //the canvas's shape. starts at the scene's settings.aspect
        ren.append(select('Aspect', ASPECTS, pathtracer.aspect,
            (aspect) => pathtracer.setAspect(aspect)));

        //samples so far, pause, an optional stopping point, start over
        ren.append(section('Samples'));
        const spp = el('div', 'gui-pose');
        ren.append(spp);
        const pauseBtn = button('Pause', () => { pathtracer.paused = !pathtracer.paused; });
        ren.append(pauseBtn);
        ren.append(numberField('Stop At (spp, 0 = never)', pathtracer.stopAt,
            (v) => { pathtracer.stopAt = Math.max(0, Math.round(v)); }));
        const refreshSpp = () => {
            let n = Math.floor(pathtracer.frameCount);
            let state = pathtracer.paused ? ' · paused'
                      : pathtracer.holding ? ' · done'
                      : '';
            spp.textContent = `${n} spp${state}`;
            pauseBtn.textContent = pathtracer.paused ? 'Resume' : 'Pause';
        };
        ren.append(button('Reset Samples', () => pathtracer.reset()));

        //--- Export: saving files ---
        const exp = panel.tab('Export');

        exp.append(button('Save Image', () => pathtracer.saveImage()));
        saveButtons(exp);

        //save the image every so many samples
        exp.append(section('Auto Save'));
        exp.append(toggle({label: 'Auto Save', value: false},
            (on) => { pathtracer.autoSave = on; }));
        exp.append(numberField('Every (spp)', pathtracer.autoSaveSPP,
            (v) => { pathtracer.autoSaveSPP = v; }));

        //HD render: one image larger than the window (js/BigRender.js). you set
        //ONE dimension; the other follows the shape of the current view, so the
        //output matches whatever you have framed on screen.
        exp.append(section('HD Render'));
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
        exp.append(select('Fix', [['Width', 'w'], ['Height', 'h']], 'w', (d) => {
            hd.fix = d;
            sizeRow.querySelector('.knob-label').textContent = (d === 'w') ? 'Width' : 'Height';
        }));
        exp.append(sizeRow);
        exp.append(numberField('Samples', hd.spp, (v) => hd.spp = v));
        exp.append(button('Start HD Render', () => {
            let s = fullSize();
            big.start(s.w, s.h, hd.spp);
        }));

        //the size it will render at, or how far along it is
        const hdInfo = el('div', 'gui-pose');
        exp.append(hdInfo);
        const refreshHd = () => {
            //grey out the tabs while it runs
            panel.el.classList.toggle('rendering', pathtracer.rendering);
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

        //update the readouts (pose, samples, HD) every frame
        const refreshUI = () => {
            refreshPose();
            refreshSpp();
            refreshHd();
            requestAnimationFrame(refreshUI);
        };
        refreshUI();

        //--- Help: the keys ---
        const help = panel.tab('Help');

        help.append(section('Panel'));
        let panelKeys = el('div', 'gui-keys');
        for(let [k, d] of [['H', 'show / hide panel'], ['X', 'save image'], ['P', 'pause / resume'],
                           ['= / −', 'nudge selected slider']]){
            panelKeys.append(el('span', 'key', k), el('span', 'desc', d));
        }
        help.append(panelKeys);

        help.append(section('Knobs'));
        let knobKeys = el('div', 'gui-keys');
        for(let [k, d] of [['click name', 'select for = / − nudging'], ['double-click name', 'reset to the scene\'s value'],
                           ['click value', 'type a value (Enter / Esc)']]){
            knobKeys.append(el('span', 'key', k), el('span', 'desc', d));
        }
        help.append(knobKeys);

        help.append(section('Camera Keys'));
        let keys = el('div', 'gui-keys');
        for(let [k, d] of KEYBINDINGS){
            keys.append(el('span', 'key', k), el('span', 'desc', d));
        }
        help.append(keys);

        help.append(section('Mouse'));
        let mouseKeys = el('div', 'gui-keys');
        for(let [k, d] of [['drag', 'orbit the view'], ['pinch', 'zoom in / out']]){
            mouseKeys.append(el('span', 'key', k), el('span', 'desc', d));
        }
        help.append(mouseKeys);
    }

    //the text of the scene's settings.js as things are now: the engine's knob
    //values, the camera, and the scene's knob values
    settingsText(pathtracer, sceneParams){
        let contents = '';
        contents += serializeUiParams(engineKnobs, this.values);
        contents += `\n\n\n`;
        contents += pathtracer.printLocation();
        contents += `\n\n`;
        let exportKeys = ['uiParams: uiParams', 'location: location'];
        if(sceneParams.length){
            contents += serializeValues(sceneParams, this.values);
            contents += `\n\n`;
            exportKeys.push('values: values');
        }
        //keep the settings the panel does not edit (sky, aspect, defines), as
        //the file had them, not as the generator later filled them in
        let authored = pathtracer.settings.authored ?? pathtracer.settings;
        for(let key of ['sky', 'aspect', 'defines']){
            if(authored[key] !== undefined){
                contents += `let ${key} = ${JSON.stringify(authored[key])};\n`;
                exportKeys.push(`${key}: ${key}`);
            }
        }
        //preview while moving, if it is on
        if(pathtracer.previewWhileMoving){
            contents += `let previewWhileMoving = true;\n`;
            exportKeys.push('previewWhileMoving: previewWhileMoving');
        }
        contents += `\nexport default {${exportKeys.join(', ')}};`;
        return contents;
    }

    //the scene's folder name, from the page's address
    sceneName(){
        let m = window.location.pathname.match(/\/(?:scenes|demos)\/([^/]+)\//);
        return m ? m[1] : null;
    }

    //show a message on a button for a moment
    flash(btn, msg){
        btn.textContent = msg;
        setTimeout(() => { btn.textContent = btn.dataset.label; }, 1200);
    }

    //write the settings into the scene's settings.js, through the dev server
    //(vite.config.js). the page then reloads
    saveToScene(pathtracer, sceneParams, btn){
        let scene = this.sceneName();
        if(!scene){ this.flash(btn, 'No scene?'); return; }
        fetch('/__save-settings', {
            method:  'POST',
            headers: {'Content-Type': 'application/json'},
            body:    JSON.stringify({scene, contents: this.settingsText(pathtracer, sceneParams)}),
        }).then(r => r.json()).then(
            res => {
                if(!res.ok && res.error) console.error('Save to Scene failed: ' + res.error);
                this.flash(btn, res.ok ? 'Saved!' : 'Failed');
            },
            ()  => this.flash(btn, 'Failed'),
        );
    }

    //download the settings as a file
    downloadSettings(pathtracer, sceneParams){
        let contents = this.settingsText(pathtracer, sceneParams);
        let file = new File([contents], 'settingsNew.js', {type: 'javascript'});
        let link = document.createElement('a');
        let url  = URL.createObjectURL(file);
        link.href = url;
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
}


export default UI;
