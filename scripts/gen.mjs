// scenegen dump / check tool. Loads a scene's description through vite (so
// import.meta.glob and ?raw imports behave exactly as in the browser), emits
// the GLSL chunk, and prints it or runs one of the gates below.
//
// usage:
//   node scripts/gen.mjs <scene>              print the emitted chunk
//   node scripts/gen.mjs <scene> --out <f>    write it to a file
//   node scripts/gen.mjs <scene> --export <name>   create an editable GLSL scene
//   node scripts/gen.mjs --catalogue          print the parsed shape catalogue
//   node scripts/gen.mjs --materials          print the parsed material catalogue
//   node scripts/gen.mjs --equations          check every variety formula's
//                                             translation against its original
//                                             (render-tests/equations/check.mjs)
//   node scripts/gen.mjs --checks             check scene inputs and renderer options
import { createServer } from 'vite';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import {settingsText} from '../js/saveSettings.js';
import {root, hasScene, sceneSource, validSceneName} from './scenes.mjs';
import path from 'node:path';


const args = process.argv.slice(2);
const flag = (f) => {
    const i = args.indexOf(f);
    if(i === -1) return null;
    args.splice(i, 1);
    return true;
};
const opt = (f) => {
    const i = args.indexOf(f);
    if(i === -1) return null;
    return args.splice(i, 2)[1];
};

const wantCatalogue = flag('--catalogue');
const wantMaterials = flag('--materials');
const wantEquations = flag('--equations');
const wantChecks    = flag('--checks');
const exportName    = opt('--export');
const outFile       = opt('--out');
if(exportName !== null && (!validSceneName(exportName) || outFile || args.length !== 1)){
    console.error('usage: npm run gen -- <scene> --export <new-name>');
    process.exit(1);
}
const sceneName     = args[0];

if(!wantCatalogue && !wantMaterials && !wantEquations && !wantChecks && !sceneName){
    console.error('usage: node scripts/gen.mjs <scene> [--out <file> | --export <new-name>]  |  --catalogue  |  --materials  |  --equations  |  --checks');
    process.exit(1);
}


//---- load through vite ----------------------------------------------------

const server = await createServer({
    root,
    server: {middlewareMode: true, ws: false},
    logLevel: 'error',
    optimizeDeps: {noDiscovery: true},
});

async function emitScene(name, settings){
    const description = (await server.ssrLoadModule(`/scenes/${name}/src/scene.js`)).default;
    const {default: prepareScene} = await server.ssrLoadModule('/js/prepareScene.js');
    return prepareScene(description, settings);
}

// Export the complete scene so the GLSL can use the same uniforms and camera.
function exportScene(destination, scene, settings){
    const folder = path.join(root, 'scenes', destination);
    if(existsSync(folder)) throw new Error(`Scene folder already exists: ${destination}`);
    const {sky, march, target} = scene;
    const knobs = scene.knobs.map(({__knob, ...knob}) => knob);
    const text = settingsText({...settings, camera: {...settings.camera, target}, scene: {sky, march, knobs}});

    mkdirSync(folder);
    const src = path.join(folder, 'src');
    mkdirSync(src);
    writeFileSync(path.join(src, 'settings.js'), text);
    writeFileSync(path.join(src, 'scene.glsl'), scene.glsl);
    console.log(`Created scenes/${destination}/src. Run npm run dev ${destination}`);
}

try{
    if(wantCatalogue){
        const {catalogueInfo} = await server.ssrLoadModule('/js/scenegen/catalogue.js');
        const {varietiesInfo} = await server.ssrLoadModule('/js/scenegen/variety.js');
        console.log(catalogueInfo());
        console.log('');
        console.log(varietiesInfo());
    }
    else if(wantMaterials){
        const {materialInfo} = await server.ssrLoadModule('/js/scenegen/materials.js');
        const presets        = await server.ssrLoadModule('/js/presets/materials.js');
        console.log(materialInfo());
        console.log('\nnamed materials (js/presets/materials.js):\n  ' + Object.keys(presets).join(', '));
        const {patterns} = await server.ssrLoadModule('/js/presets/procedural.js');
        console.log('\nprocedural finishes (docs/material-fields.md):\n  ' + Object.keys(patterns).join(', '));
        console.log('  pigment multiplies pattern color. tint sets absorption in the material.');
        console.log('  patterns.walnut().color gives one channel.');
        console.log('  Use proceduralColor(source, options) for RGB or recipe(source, defaults) for a finish.');
    }
    else if(wantEquations){
        //every formula, translated and run against its original
        //(render-tests/equations/check.mjs, which also runs on its own)
        await import('../render-tests/equations/check.mjs');
    }
    else if(wantChecks){
        await import('../render-tests/scenegen/source.mjs');
        await server.ssrLoadModule('/render-tests/scenegen/checks.mjs');
        console.log('Scene API checks passed');
    }
    else{
        if(!hasScene(sceneName)) throw new Error(`Unknown scene '${sceneName}'`);
        const handwritten = sceneSource(sceneName) === 'scene.glsl';
        if(exportName){
            if(handwritten) throw new Error('Already handwritten. Copy its scene folder to make a new version.');
            const settings = (await server.ssrLoadModule(`/scenes/${sceneName}/src/settings.js`)).default;
            exportScene(exportName, await emitScene(sceneName, settings), settings);
        }
        else{
            const chunk = handwritten
                ? readFileSync(path.join(root, 'scenes', sceneName, 'src/scene.glsl'), 'utf8')
                : (await emitScene(sceneName, {})).glsl;
            if(outFile){
                writeFileSync(outFile, chunk, 'utf8');
                console.log(`${sceneName}: wrote ${outFile}`);
            }
            else console.log(chunk);
        }
    }
}
catch(error){
    console.error(wantChecks ? error : 'gen: ' + error.message);
    process.exitCode = 1;
}
finally{
    await server.close();
}
