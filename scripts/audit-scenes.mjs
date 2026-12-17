// Read-only inventory of every scene: how its files are organised, how long
// its generated GLSL is, and any saved control that is unknown or out of range.
// Run with node scripts/audit-scenes.mjs [scene ...]. No browser required.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {sceneFiles} from './sceneFiles.mjs';
import {createServer} from 'vite';
import {listScenes, root, sceneSource} from './scenes.mjs';

const selected = process.argv.slice(2);
const names = selected.length ? selected : listScenes();
const server = await createServer({
    root,
    server: {middlewareMode: true, ws: false},
    optimizeDeps: {noDiscovery: true},
    logLevel: 'error',
});

const entries = new Map();
const rows = [];
const warnings = [];

function checkControls(name, scene, saved = {}){
    const symbols = new Set(scene.glsl.match(/\b\w+\b/g));
    for(const key of Object.keys(saved)){
        if(!scene.knobs.some(k => k.name === key)) warnings.push([name, key, 'unknown saved control']);
    }
    for(const k of scene.knobs){
        if(!symbols.has(k.uniform ?? k.name)) warnings.push([name, k.name, 'absent from scene GLSL']);
        if(k.type !== 'float' && k.type !== 'int') continue;
        const value = Object.hasOwn(saved, k.name) ? saved[k.name] : k.value;
        if(!Number.isFinite(value) || (k.type === 'int' && !Number.isInteger(value))){
            warnings.push([name, k.name, 'invalid ' + k.type, value]);
        }else if(value < k.min || value > k.max){
            warnings.push([name, k.name, value, 'outside', k.min, k.max]);
        }
    }
}

async function inspect(name, prepare){
    const file = sceneSource(name);
    if(!file) throw new Error('Missing scene source');
    const files = sceneFiles(name);
    const folder = '/scenes/' + name + '/src/';
    const text = readFileSync(join(root, folder, file), 'utf8');
    if(!entries.has(text)) entries.set(text, []);
    entries.get(text).push(name);

    const load = async path => (await server.ssrLoadModule(folder + path)).default;
    const settings = await load('settings.js');
    const description = file === 'scene.js' ? await load(file) : text;
    const scene = prepare(description, settings);
    checkControls(name, scene, settings.values);
    const lines = scene.glsl.trimEnd().split('\n');
    rows.push({
        name, file,
        family: files.some(file => file.startsWith('shared/')),
        sourceLines: text.trimEnd().split('\n').length,
        sibling: /from\s*['"]\.\.\/\.\.\/[\w-]+\/src\//.test(text),
        shared: /from\s*['"]\.\.\/\.\.\/[\w-]+\.js['"]/.test(text),
        shader: /from\s*['"][^'"]+\.glsl\?raw/.test(text),
        reexport: /export\s*\{[^}]*\bdefault\s*\}\s*from/.test(text),
        walk: scene.glsl.includes('#define SCENE_SUBSURFACE') ? scene.march?.interior ?? 'endpoint' : null,
        lines: lines.length,
        longest: Math.max(...lines.map(line => line.length)),
    });
}

try{
    const {default: prepare} = await server.ssrLoadModule('/js/prepareScene.js');
    for(const name of names){
        try{
            await inspect(name, prepare);
        }catch(error){
            console.error(name, error.message);
            process.exitCode = 1;
        }
    }
}finally{
    await server.close();
}

const count = test => rows.filter(test).length;
console.log(rows.length, 'prepared of', names.length);
console.log(count(r => r.file === 'scene.js'), 'JavaScript entries');
console.log(count(r => r.sibling), 'entries with direct sibling scene imports');
console.log(count(r => r.family), 'entries using scenes/shared/');
console.log(count(r => r.shared), 'entries importing a module in the scenes root');
console.log(count(r => r.shader), 'entries directly importing GLSL text');
console.log(count(r => r.reexport), 'entries re-exporting a shared definition');
for(const mode of ['endpoint', 'march']){
    const group = rows.filter(r => r.walk === mode);
    if(group.length) console.log(mode, 'walk in', group.length, 'scenes', group.map(r => r.name).join(' '));
}
console.log(count(r => r.sourceLines <= 5), 'entries of five lines or fewer');
for(const group of entries.values()){
    if(group.length > 1) console.log('Identical entry text', ...group);
}
console.log(count(r => r.longest > 160), 'scene chunks with lines over 160 characters');
const longest = rows.sort((a, b) => b.longest - a.longest).slice(0, 10);
console.table(longest, ['name', 'sourceLines', 'lines', 'longest']);
console.log(warnings.length, 'control observations');
for(const warning of warnings) console.log(...warning);
