// Write a scene's camera, panel values and options as settings.js text.

import {downloadBlob} from './browser.js';

// Write the pose as a block you can also paste into another scene.
// Six decimals place the camera far more finely than a pixel can show.
export function cameraText({position, facing, target}){
    const list = values => values.map(x => +x.toFixed(6)).join(', ');
    const pivot = target ? `        target: [${list(target)}],\n` : '';
    const rows = [];
    for(let i = 0; i < 9; i += 3){
        rows.push('            ' + list(facing.slice(i, i + 3)) + ',');
    }
    return `    camera: {
        position: [${list(position)}],
${pivot}        facing: [
${rows.join('\n')}
        ],
    },`;
}

function valueBlock(name, values){
    const lines = [];
    for(const [key, value] of Object.entries(values)){
        const text = Array.isArray(value) ? `[${value.join(', ')}]` : JSON.stringify(value);
        lines.push(`        ${key}: ${text},`);
    }
    return `    ${name}: {\n${lines.join('\n')}\n    },`;
}

// Save to Scene replaces this file. Keep a handwritten shader's inputs
// separate from the values changed in the panel, with one knob per line.
function sceneBlock({knobs = [], ...options}){
    const lines = [];
    for(const [name, value] of Object.entries(options)){
        if(value !== undefined) lines.push(`        ${name}: ${JSON.stringify(value)},`);
    }
    if(knobs.length){
        lines.push('        knobs: [');
        for(const knob of knobs) lines.push(`            ${JSON.stringify(knob)},`);
        lines.push('        ],');
    }
    return `    scene: {\n${lines.join('\n')}\n    },`;
}

// One default export. Leave empty sections out so an unsaved knob keeps
// following its declaration.
export function settingsText({camera, uiParams = {}, values = {}, aspect, scene}){
    const blocks = [cameraText(camera)];
    if(scene && Object.keys(scene).length) blocks.push(sceneBlock(scene));
    if(aspect != null) blocks.push(`    aspect: ${aspect},`);
    if(Object.keys(uiParams).length) blocks.push(valueBlock('uiParams', uiParams));
    if(Object.keys(values).length) blocks.push(valueBlock('values', values));
    return `export default {\n${blocks.join('\n\n')}\n};\n`;
}

function currentSettings(tracer, knobs){
    const uiParams = {}, values = {};
    for(const k of [...knobs.camera, ...knobs.render, ...knobs.view]) uiParams[k.name] = k.value;
    uiParams.view = tracer.selectedView.id;
    for(const k of knobs.scene) values[k.name] = k.value;
    return settingsText({camera: tracer.controls.pose(), aspect: tracer.aspect, scene: tracer.sceneOptions, uiParams, values});
}

// The scene's folder name, read from the page's address.
export function sceneName(){
    const m = window.location.pathname.match(/\/scenes\/([^/]+)\//);
    return m ? m[1] : null;
}

// Write the settings into the scene's settings.js through the dev server
// (vite.config.js), which then reloads the page. Resolves to a short
// status word for the button.
export function saveToScene(pathtracer, knobs){
    const scene = sceneName();
    if(!scene){ return Promise.resolve('No scene?'); }
    return fetch('/__save-settings', {
        method:  'POST',
        headers: {'Content-Type': 'application/json'},
        body:    JSON.stringify({scene, contents: currentSettings(pathtracer, knobs)}),
    }).then(r => r.json()).then(
        res => {
            if(!res.ok && res.error) console.error('Save to Scene failed: ' + res.error);
            return res.ok ? 'Saved!' : 'Failed';
        },
        ()  => 'Failed',
    );
}

// Download the settings as a file.
export function downloadSettings(pathtracer, knobs){
    const contents = currentSettings(pathtracer, knobs);
    downloadBlob(new Blob([contents], {type: 'text/javascript'}), 'settingsNew.js');
}
