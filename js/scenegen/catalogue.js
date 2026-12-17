// Read the two shape libraries independently. File names never pair them.
// SDFs describe subjects. Only trace/ supplies lamps and backdrops.

import {definitions} from './readGLSL.js';
import {fail} from './check.js';

const SDF = import.meta.glob('../../glsl/library/shapes/sdf/**/*.glsl',
                             {query: '?raw', import: 'default', eager: true});
const TRACE = import.meta.glob('../../glsl/library/shapes/trace/**/*.glsl',
                               {query: '?raw', import: 'default', eager: true});

// Shape inputs are named. Only trailing out floats can define regions.
function parameters(fn, file){
    const seen = new Set();
    return fn.args.map(arg => {
        const match = arg.match(/^(out )?(\w+) ([A-Za-z_]\w*)$/);
        const where = `${file}: ${fn.name}`;
        if(!match) fail(`${where}: cannot read the parameter '${arg}'`);
        const [, out, type, name] = match;
        if(seen.has(name)) fail(`${where}: duplicate parameter '${name}'`);
        seen.add(name);
        return {type, name, out: !!out};
    });
}

// A helper takes the same named inputs as the entry point, in any order or subset.
function helper(fn, shape, prefix, result){
    if(!fn) return null;
    const where = `${shape.file}: ${fn.name}`;
    if(result && fn.type !== result) fail(`${where} must return ${result}`);
    const args = parameters(fn, shape.file);
    if(!prefix.every((type, i) => args[i]?.type === type && !args[i].out)){
        fail(`${where} must start with ${prefix.join(', ')}`);
    }
    return args.slice(prefix.length).map(({name, type, out}) => {
        const input = shape.params.find(p => p.name === name);
        if(!input) fail(`${where}: '${name}' is not a parameter of ${shape.signature}`);
        if(out || type !== input.type) fail(`${where}: expected '${input.type} ${name}' as in ${shape.signature}`);
        return name;
    });
}

// Read all shape names first. soddyLimitCavityData belongs to soddyLimit,
// even when soddy is defined earlier in the same file.
function withHitData(shapes, functions){
    const longestFirst = [...shapes].sort((a, b) => b.stem.length - a.stem.length);
    for(const shape of shapes) shape.dataOutputs = [];
    for(const f of functions){
        if(!f.name.endsWith('Data')) continue;
        const owner = f.name.slice(0, -'Data'.length);
        const shape = longestFirst.find(s => owner.startsWith(s.stem));
        if(!shape) continue;
        const suffix = f.name.slice(shape.stem.length);
        const inject = suffix[0].toLowerCase() + suffix.slice(1);
        shape.dataOutputs.push({fn: f.name, type: f.type, params: helper(f, shape, ['vec3']), inject});
    }
    return shapes;
}

function readSdf(file, src){
    const functions = definitions(src);
    const shapes = [];
    for(const fn of functions){
        if(fn.name.endsWith('Trace')) fail(`${file}: ${fn.name} belongs in shapes/trace/. Use Distance for a subject.`);
        if(!fn.name.endsWith('Distance') || !['float','void'].includes(fn.type)) continue;
        if(!fn.args[0]?.startsWith('vec3 ')) continue;
        const stem = fn.name.slice(0, -'Distance'.length);
        const inputs = parameters(fn, file).slice(1);
        const params = inputs.filter(p => !p.out);
        const outputs = inputs.slice(params.length);
        if((fn.type === 'void') !== !!outputs.length || outputs.some(p => !p.out || p.type !== 'float')){
            fail(`${file}: ${fn.name} must return float, or void with trailing out float regions`);
        }
        const regions = outputs.length ? outputs.map(p => p.name) : null;
        const shape = {stem, file, signature: fn.name, params, regions};
        shape.bound = helper(functions.find(f => f.name === stem + 'Bound'), shape, ['vec3'], 'float');
        shapes.push(shape);
    }
    return withHitData(shapes, functions);
}

function readTrace(file, src){
    const functions = definitions(src);
    const shapes = [];
    for(const fn of functions){
        if(fn.name.endsWith('Distance')) fail(`${file}: ${fn.name} belongs in shapes/sdf/.`);
        if(!fn.name.endsWith('Trace')) continue;
        const stem = fn.name.slice(0, -'Trace'.length);
        const normal = functions.find(f => f.name === stem + 'Normal');
        if(!normal) fail(`${file}: ${fn.name} needs ${stem}Normal(vec3 p, ...)`);
        const params = parameters(fn, file).slice(2);
        const shape = {stem, file, signature: fn.name, params};
        helper(fn, shape, ['Ray', 'vec3'], 'float');
        shape.normal = helper(normal, shape, ['vec3'], 'vec3');
        shapes.push(shape);
    }
    return withHitData(shapes, functions);
}

function catalogueOf(files, read){
    const result = new Map();
    for(const [path, src] of Object.entries(files)){
        const file = path.replace(/^(\.\.\/)+/, '');
        for(const shape of read(file, src)){
            const before = result.get(shape.stem);
            if(before) fail(`the shape '${shape.stem}' is in both ${before.file} and ${file}`);
            result.set(shape.stem, shape);
        }
    }
    return result;
}

export const catalogue = catalogueOf(SDF, readSdf);
export const traceCatalogue = catalogueOf(TRACE, readTrace);

// The shapes in a file kept beside a scene (imported with ?raw), by name.
// A scene can use several shapes from the same source. Collect it once.
export function readShapes(src){
    if(typeof src !== 'string') fail('shapes(source): import a GLSL file with ?raw.');
    const shapes = readSdf('(the scene)', src);
    if(!shapes.length) fail('shapes(source): expected <name>Distance.');
    const local = {__shapeSource: true, src, names: []};
    for(const shape of shapes){
        const existing = catalogue.get(shape.stem);
        if(existing) fail(`shapes(source): ${shape.signature} already exists in ${existing.file}. Rename your local shape.`);
        if(local.names.includes(shape.stem)) fail(`Local shape '${shape.signature}' is defined twice.`);
        local.names.push(shape.stem);
        shape.local = local;
    }
    return shapes;
}

export function catalogueInfo(){
    const parameters = s => s.params.length ? `{${s.params.map(p => p.name).join(', ')}}` : '';
    const subjects = [...catalogue].map(([name, s]) =>
        `lib.${name}(${parameters(s)})`
        + (s.regions ? ` -> ${s.regions.join(', ')}` : '') + (s.bound ? ' [bound]' : '')
    );
    const traced = [...traceCatalogue].map(([name, s]) =>
        `trace.${name}(name, {at, ${s.params.map(p => p.name).join(', ')}, material})`
    );
    return ['Subjects (SDF)', ...subjects, '', 'Environment and lights', ...traced].join('\n');
}
