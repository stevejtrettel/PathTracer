//-------------------------------------------------
// THE CATALOGUE — shape definitions read from GLSL
//
// a shape file is plain GLSL, in glsl/library/shapes/ or beside a scene. this reads
// what a file offers off its function names (docs/shape-library.md):
//
//   float <name>Distance(vec3 p, ...)                a shape; p is in its own coordinates
//   void  <name>Distance(vec3 p, ..., out float a,   a shape with several regions, one
//                                     out float b)   `out float` each: one call gives all
//   float <name>Bound(vec3 p, ...)                   optional: cheaper, never overestimates
//   float <name>Trace(Ray ray, vec3 centre, ...)     optional: an exact intersection (world)
//   <type> <name><Something>Data(vec3 q, ...)        optional: what a material may ask
//
//   vec3 <name>Normal(vec3 p, ...)                  local normal at an exact hit
//
// A Trace + Normal pair can stand alone for an environment or a light.
// Distance defines the named inputs when present. Otherwise Trace does.
// a file may hold several shapes, and any other function in it is a helper.
// there are no companion JS files: the GLSL is the only description.
//
//   lib.ball({radius: 1.2})             a shape from glsl/library/shapes/
//   shapes(source).filledBottle({...})    a shape from a file beside the scene
//
// two folders of glsl/library/shapes/ are not read here: ops/ (the operators, which
// every shader has already) and varieties/ (the equations: variety.js).
//-------------------------------------------------

import {definitions} from './readGLSL.js';
import {fail} from './check.js';

// Keep the glob positive so Vite notices new files during development.
// Filter out the operators and equations below.
const RAW = import.meta.glob('../../glsl/library/shapes/**/*.glsl',
                             {query: '?raw', import: 'default', eager: true});

//-------------------------------------------------
// reading one file
//-------------------------------------------------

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

// A helper takes the same named inputs as Distance, in any order or subset.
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

function readFile(file, src){
    const functions = definitions(src);
    const shapes = [];
    for(const fn of functions){
        const traceOnly = fn.name.endsWith('Trace') && fn.args[0]?.startsWith('Ray ');
        const stem = fn.name.replace(/(Distance|Trace)$/, '');
        const find = suffix => functions.find(f => f.name === stem + suffix);
        if(traceOnly){
            if(find('Distance')) continue;
            if(!find('Normal')) fail(`${file}: ${fn.name} needs ${stem}Normal(vec3 p, ...)`);
        }else{
            if(!fn.name.endsWith('Distance') || !['float','void'].includes(fn.type)) continue;
            if(!fn.args[0]?.startsWith('vec3 ')) continue;
        }
        const inputs = parameters(fn, file).slice(traceOnly ? 2 : 1);
        const params = inputs.filter(p => !p.out);
        const outputs = inputs.slice(params.length);
        if((fn.type === 'void') !== !!outputs.length || outputs.some(p => !p.out || p.type !== 'float')){
            fail(`${file}: ${fn.name} must return float, or void with trailing out float regions`);
        }

        const regions = outputs.length ? outputs.map(p => p.name) : null;
        const shape = {stem, file, signature: fn.name, traceOnly, params, regions, dataOutputs: []};
        shape.bound = helper(find('Bound'), shape, ['vec3'], 'float');
        shape.trace = helper(find('Trace'), shape, ['Ray', 'vec3'], 'float');
        shape.normal = helper(find('Normal'), shape, ['vec3'], 'vec3');
        for(const data of functions){
            if(!data.name.startsWith(stem) || !data.name.endsWith('Data')) continue;
            const suffix = data.name.slice(stem.length);
            const inject = suffix[0].toLowerCase() + suffix.slice(1);
            const params = helper(data, shape, ['vec3']);
            shape.dataOutputs.push({fn: data.name, type: data.type, params, inject});
        }
        shapes.push(shape);
    }
    return shapes;
}

//-------------------------------------------------
// the library
//-------------------------------------------------

export const catalogue = new Map();   //shape name -> shape

// Read each trace file alongside its SDF when the two share a filename.
// A trace file with no matching SDF defines an environment shape on its own.
const files = new Map(Object.entries(RAW));
for(const [path, src] of files){
    if(path.includes('/trace/')) continue;
    const pair = '../../glsl/library/shapes/trace/' + path.split('/').pop();
    if(files.has(pair)){
        files.set(path, src + '\n' + files.get(pair));
        files.delete(pair);
    }
}
for(const [path, src] of files){
    const file = path.replace(/^(\.\.\/)+/, '');
    if(/^glsl\/library\/shapes\/(?:_[^/]*$|ops\/|varieties\/)/.test(file)) continue;
    for(const shape of readFile(file, src)){
        const before = catalogue.get(shape.stem);
        if(before) fail(`the shape '${shape.stem}' is in both ${before.file} and ${file}`);
        catalogue.set(shape.stem, shape);
    }
}

//the shapes in a file kept beside a scene (imported with ?raw), by name.
//A scene can use several shapes from the same source. Collect it once.
export function readShapes(src){
    if(typeof src !== 'string') fail('shapes(source): import a GLSL file with ?raw.');
    const shapes = readFile('(the scene)', src);
    if(!shapes.length) fail('shapes(source): expected <name>Distance or a <name>Trace and <name>Normal pair.');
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

//what the parser found, for `npm run gen -- --catalogue`
export function catalogueInfo(){
    return [...catalogue].map(([name, s]) =>
        `${name}(${s.params.map(p => p.name).join(', ')})`
        + (s.regions ? ` -> ${s.regions.join(', ')}` : '')
        + (s.trace ? ' [trace]' : '') + (s.bound ? ' [bound]' : '')
    ).join('\n');
}
