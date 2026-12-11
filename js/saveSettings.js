import {downloadBlob} from "./browser.js";

//Write the pose as a block you can also paste into another scene.
export function cameraText({position, facing}){
    const rows = [];
    for(let i = 0; i < 9; i += 3){
        rows.push('            ' + facing.slice(i, i + 3).join(', ') + ',');
    }
    return `    camera: {
        position: [${position.join(', ')}],
        facing: [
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

//One default export. Leave empty sections out so an unsaved knob keeps
//following its declaration in scene.js.
export function settingsText({camera, uiParams = {}, values = {}, aspect}){
    const blocks = [cameraText(camera)];
    if(aspect != null) blocks.push(`    aspect: ${aspect},`);
    if(Object.keys(uiParams).length) blocks.push(valueBlock('uiParams', uiParams));
    if(Object.keys(values).length) blocks.push(valueBlock('values', values));
    return `export default {\n${blocks.join('\n\n')}\n};\n`;
}

function currentSettings(tracer, knobs){
    const uiParams = {}, values = {};
    for(const k of [...knobs.camera, ...knobs.render, ...knobs.debug]) uiParams[k.name] = k.value;
    for(const k of knobs.scene) values[k.name] = k.value;
    return settingsText({camera: tracer.camera.pose(), aspect: tracer.aspect, uiParams, values});
}


//the scene's folder name, from the page's address
function sceneName(){
    let m = window.location.pathname.match(/\/scenes\/([^/]+)\//);
    return m ? m[1] : null;
}


//write the settings into the scene's settings.js, through the dev server
//(vite.config.js). the page then reloads. gives back a word for how it went
function saveToScene(pathtracer, knobs){
    let scene = sceneName();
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


//download the settings as a file
function downloadSettings(pathtracer, knobs){
    let contents = currentSettings(pathtracer, knobs);
    downloadBlob(new Blob([contents], {type: 'text/javascript'}), 'settingsNew.js');
}


export {sceneName, saveToScene, downloadSettings};
