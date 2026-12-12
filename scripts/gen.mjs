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
//   node scripts/gen.mjs --goldens            BYTE-compare every scene's chunk
//                                             against render-tests/goldens/
//   node scripts/gen.mjs --goldens --write    (re)bake the goldens
//   node scripts/gen.mjs --equations          check every variety formula's
//                                             translation against its original
//                                             (render-tests/equations/check.mjs)
//   node scripts/gen.mjs --checks             run the generator's edge cases
//                                             (render-tests/scenegen/checks.mjs):
//                                             inputs no scene uses, each either
//                                             refused or emitted correctly
//
// The goldens are the emitter's regression gate: they pin the exact output of
// every generated scene, so an emitter change shows its full blast radius as
// a git diff of render-tests/goldens/. Bake deliberately, after eyeballing.
import { createServer } from 'vite';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import {settingsText} from '../js/saveSettings.js';
import {root, hasScene, listScenes, sceneSource, validSceneName} from './scenes.mjs';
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
const wantGoldens   = flag('--goldens');
const wantEquations = flag('--equations');
const wantChecks    = flag('--checks');
const wantWrite     = flag('--write');
const exportName    = opt('--export');
const outFile       = opt('--out');
if(exportName !== null && (!validSceneName(exportName) || outFile || args.length !== 1)){
    console.error('usage: npm run gen -- <scene> --export <new-name>');
    process.exit(1);
}
const sceneName     = args[0];

if(!wantCatalogue && !wantMaterials && !wantGoldens && !wantEquations && !wantChecks && !sceneName){
    console.error('usage: node scripts/gen.mjs <scene> [--out <file> | --export <new-name>]  |  --catalogue  |  --materials  |  --goldens [--write]  |  --equations  |  --checks');
    process.exit(1);
}


//first point of divergence, with context — the actual debugging tool
function reportDiff(a, b){
    let i = 0;
    while(i < a.length && i < b.length && a[i] === b[i]) i++;
    const ctx = (s) => s.slice(Math.max(0, i - 60), i + 80);
    console.error('MISMATCH at offset ' + i);
    console.error('  emitted:  ...' + ctx(a) + '...');
    console.error('  expected: ...' + ctx(b) + '...');
}


//---- load through vite ----------------------------------------------------

const server = await createServer({
    root,
    server: {middlewareMode: true, ws: false},
    logLevel: 'error',
    optimizeDeps: {noDiscovery: true},
});

//every scene evaluates in this one process: start each from empty knob/field
//registries, so a scene that threw cannot leak its declarations into the next
async function clearRegistries(){
    (await server.ssrLoadModule('/js/scenegen/declare.js')).clear();
}

async function emitScene(name){
    await clearRegistries();
    const description = (await server.ssrLoadModule(`/scenes/${name}/src/scene.js`)).default;
    const {emit}      = await server.ssrLoadModule('/js/scenegen/index.js');
    return emit(description);
}

// Export the complete scene so the GLSL can use the same uniforms and camera.
async function exportScene(name, destination, scene){
    const folder = path.join(root, 'scenes', destination);
    if(existsSync(folder)) throw new Error(`Scene folder already exists: ${destination}`);
    const settings = (await server.ssrLoadModule(`/scenes/${name}/src/settings.js`)).default;
    const {sky, march, target, defines} = scene;
    const knobs = scene.knobs.map(({__knob, ...knob}) => knob);
    const text = settingsText({...settings, scene: {sky, march, target, defines, knobs}});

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
    }
    else if(wantEquations){
        //every formula, translated and run against its original
        //(render-tests/equations/check.mjs, which also runs on its own)
        await import('../render-tests/equations/check.mjs');
    }
    else if(wantChecks){
        const {emit} = await server.ssrLoadModule('/js/scenegen/index.js');
        const {sceneKnobs} = await server.ssrLoadModule('/js/shaderData/knobs.js');
        const cases  = (await server.ssrLoadModule('/render-tests/scenegen/checks.mjs')).default;
        let failed = 0;
        for(const c of cases){
            await clearRegistries();
            //a case may bring its own settings (saved knob values); what the loader
            //warns about is collected and handed to the check, not printed
            let out = null, error = null;
            const warnings = [], warn = console.warn;
            console.warn = (msg) => warnings.push(String(msg));
            try{
                out = emit(c.build());
                out.knobs = sceneKnobs(out.knobs, c.settings?.values);
            }
            catch(e){ error = e; }
            finally{ console.warn = warn; }
            let problem;
            if(c.throws){
                problem = !error ? 'emitted, but should have been refused'
                        : c.throws.test(error.message) ? null
                        : `refused for the wrong reason: ${error.message}`;
            }
            else if(error){ problem = `threw: ${error.message}`; }
            else{
                const names = [...out.glsl.matchAll(/^const\s+\w+\s+(\w+)\s*=/gm)].map(m => m[1]);
                const dup   = names.find((n, i) => names.indexOf(n) !== i);
                problem = dup ? `const ${dup} declared twice` : c.check(out.glsl, out, warnings);
            }
            if(problem){ console.error(`${c.name}: FAILED — ${problem}`); failed++; }
            else{ console.log(`${c.name}: OK${c.throws ? ' (refused)' : ''}`); }
        }
        if(failed) process.exitCode = 1;
    }
    else if(wantGoldens){
        const goldenDir = path.join(root, 'render-tests', 'goldens');
        mkdirSync(goldenDir, {recursive: true});
        let failed = 0;
        for(const name of listScenes()){
            if(sceneSource(name) === 'scene.glsl') continue;
            const {glsl: chunk} = await emitScene(name);
            const golden = path.join(goldenDir, `${name}.glsl`);
            if(wantWrite){
                writeFileSync(golden, chunk, 'utf8');
                console.log(`${name}: baked render-tests/goldens/${name}.glsl`);
            }
            else if(!existsSync(golden)){
                console.error(`${name}: NO GOLDEN — bake with \`npm run gen -- --goldens --write\``);
                failed++;
            }
            else{
                const ref = readFileSync(golden, 'utf8');
                if(chunk === ref){ console.log(`${name}: OK`); }
                else{ console.error(`${name}: DIFFERS from its golden`); reportDiff(chunk, ref); failed++; }
            }
        }
        if(failed) process.exitCode = 1;
    }
    else{
        if(!hasScene(sceneName)) throw new Error(`Unknown scene '${sceneName}'`);
        const handwritten = sceneSource(sceneName) === 'scene.glsl';
        const scene = handwritten ? null : await emitScene(sceneName);
        if(exportName){
            if(handwritten) throw new Error('Already handwritten. Copy its scene folder to make a new version.');
            await exportScene(sceneName, exportName, scene);
        }
        else{
            const chunk = handwritten
                ? readFileSync(path.join(root, 'scenes', sceneName, 'src/scene.glsl'), 'utf8')
                : scene.glsl;
            if(outFile){
                writeFileSync(outFile, chunk, 'utf8');
                console.log(`${sceneName}: wrote ${outFile}`);
            }
            else console.log(chunk);
        }
    }
}
catch(error){
    console.error('gen: ' + error.message);
    process.exitCode = 1;
}
finally{
    await server.close();
}
