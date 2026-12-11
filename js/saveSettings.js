import {serializeValues, serializeUiParams} from "./shaderData/knobs.js";
import {engineKnobs} from "./shaderData/engineKnobs.js";
import {downloadBlob} from "./gui/widgets.js";


//-------------------------------------------------
// SAVING A SCENE'S SETTINGS
//-------------------------------------------------
// a scene's settings.js holds what the panel and the camera were at when it
// was saved: the engine's knob values, the camera, and the scene's knob
// values. `values` is every knob's current value by name (js/UI.js keeps it).


//the text of the scene's settings.js as things are now
function settingsText(pathtracer, values){
    let sceneKnobs = pathtracer.settings.params ?? [];

    let contents = '';
    contents += serializeUiParams(engineKnobs, values);
    contents += `\n\n\n`;
    contents += pathtracer.printLocation();
    contents += `\n\n`;
    let exportKeys = ['uiParams: uiParams', 'location: location'];
    if(sceneKnobs.length){
        contents += serializeValues(sceneKnobs, values);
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
    contents += `\nexport default {${exportKeys.join(', ')}};`;
    return contents;
}


//the scene's folder name, from the page's address
function sceneName(){
    let m = window.location.pathname.match(/\/scenes\/([^/]+)\//);
    return m ? m[1] : null;
}


//write the settings into the scene's settings.js, through the dev server
//(vite.config.js). the page then reloads. gives back a word for how it went
function saveToScene(pathtracer, values){
    let scene = sceneName();
    if(!scene){ return Promise.resolve('No scene?'); }
    return fetch('/__save-settings', {
        method:  'POST',
        headers: {'Content-Type': 'application/json'},
        body:    JSON.stringify({scene, contents: settingsText(pathtracer, values)}),
    }).then(r => r.json()).then(
        res => {
            if(!res.ok && res.error) console.error('Save to Scene failed: ' + res.error);
            return res.ok ? 'Saved!' : 'Failed';
        },
        ()  => 'Failed',
    );
}


//download the settings as a file
function downloadSettings(pathtracer, values){
    let contents = settingsText(pathtracer, values);
    downloadBlob(new Blob([contents], {type: 'text/javascript'}), 'settingsNew.js');
}


export {settingsText, sceneName, saveToScene, downloadSettings};
