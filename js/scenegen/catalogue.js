//-------------------------------------------------
// THE CATALOGUE — shape files read into shape builders
//
// a shape file is plain GLSL, in glsl/shapes/ or beside a scene. this reads
// what a file offers off its function names (docs/shape-library.md):
//
//   float <name>Distance(vec3 p, ...)                a shape; p is in its own coordinates
//   void  <name>Distance(vec3 p, ..., out float a,   a shape with several regions, one
//                                     out float b)   `out float` each: one call gives all
//   float <name>Bound(vec3 p, ...)                   optional: cheaper, never overestimates
//   float <name>Trace(Ray ray, vec3 centre, ...)     optional: an exact intersection (world)
//   <type> <name><Something>Data(vec3 q, ...)        optional: what a material may ask
//
// the parameters of Bound, Trace and Data must be among those of Distance.
// a file may hold several shapes, and any other function in it is a helper.
// there are no companion JS files: the GLSL is the only description.
//
//   lib.ball({radius: 1.2})             a shape from glsl/shapes/
//   shapes(source).filledBottle({...})    a shape from a file beside the scene
//
// two folders of glsl/shapes/ are not read here: ops/ (the operators, which
// every shader has already) and varieties/ (the equations: variety.js).
//-------------------------------------------------

const RAW = import.meta.glob(['../../glsl/shapes/**/*.glsl',
                              '!../../glsl/shapes/_*.glsl',
                              '!../../glsl/shapes/ops/**',
                              '!../../glsl/shapes/varieties/**'],
                             {query: '?raw', import: 'default', eager: true});

//the files every shader has already are the ones _vocabulary.glsl includes.
//a scene must not paste one of those in a second time
const VOCAB = import.meta.glob('../../glsl/shapes/_vocabulary.glsl',
                               {query: '?raw', import: 'default', eager: true});
const everywhere = new Set(Object.values(VOCAB).flatMap(
    src => [...src.matchAll(/^\s*#include\s+\.\/(\S+)/gm)].map(m => `glsl/shapes/${m[1]}`)));


//-------------------------------------------------
// reading one file
//-------------------------------------------------

const noComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');

//`[out] type name`, ... -> [{out, type, name}]
function parameters(text, where){
    const result = [];
    for(const part of text.split(',')){
        const raw = part.trim();
        if(!raw) continue;
        const match = raw.match(/^(out\s+)?(\w+)\s+(\w+)$/);
        if(!match) throw new Error(`scenegen: ${where}: cannot read the parameter '${raw}'`);
        const [, out, type, name] = match;
        result.push({out: !!out, type, name});
    }
    return result;
}

//the parameters of `<fn>(...)` after its leading ones, each of which must be a parameter of the shape
function extra(code, fn, leading, shape, where){
    const m = code.match(new RegExp(`\\b\\w+\\s+${fn}\\s*\\(([^)]*)\\)`));
    if(!m) return null;
    const all = parameters(m[1], `${where}: ${fn}`);
    const count = leading[0].split(',').length;      //how many parameters come before the shape's own
    const got = all.slice(0, count).map(a => `${a.type} ${a.name}`).join(', ');
    if(!leading.includes(got)){
        throw new Error(`scenegen: ${where}: ${fn} must start (${leading.join(') or (')}), not (${got})`);
    }
    const names = all.slice(count).map(a => a.name);
    for(const n of names){
        if(!shape.params.some(p => p.name === n)){
            throw new Error(`scenegen: ${where}: ${fn} takes '${n}', which ${shape.stem}Distance does not have`);
        }
    }
    return names;
}

//A function like roomFaceData gives a material a local called faceData.
//A prototype and its definition count as one function.
function dataFunctions(code, shape, file){
    const pattern = new RegExp(`\\b(\\w+)\\s+(${shape.stem}\\w*Data)\\s*\\(`, 'g');
    const outputs = [];
    for(const [, type, fn] of code.matchAll(pattern)){
        if(outputs.some(output => output.fn === fn)) continue;
        const suffix = fn.slice(shape.stem.length);
        const inject = suffix[0].toLowerCase() + suffix.slice(1);
        const params = extra(code, fn, ['vec3 q', 'vec3 p'], shape, file);
        outputs.push({fn, type, params, inject});
    }
    return outputs;
}

//every shape a source offers, and the source as one thing to paste into a shader
function readFile(file, src, vocabulary){
    const code = noComments(src);
    const source = {file, src, vocabulary, shapes: []};

    for(const m of code.matchAll(/\b(float|void)\s+(\w+)Distance\s*\(([^)]*)\)/g)){
        const [, returns, stem, list] = m, where = `${file}: ${stem}Distance`;
        const all = parameters(list, where);
        //a function of something other than a point (varietyDistance) is a helper
        if(!all.length || all[0].type !== 'vec3' || all[0].out) continue;
        const params  = all.slice(1).filter(a => !a.out).map(a => ({name: a.name, type: a.type}));
        const regions = all.filter(a => a.out).map(a => a.name);
        if((returns === 'void') !== (regions.length > 0)){
            throw new Error(`scenegen: ${where}: a shape returns its distance as a float; a shape with several `
                + `regions returns void and has one 'out float' for each`);
        }
        const shape = {stem, source, params, regions: regions.length ? regions : null};
        shape.bound = extra(code, `${stem}Bound`, ['vec3 p'], shape, file);
        shape.trace = extra(code, `${stem}Trace`, ['Ray ray, vec3 centre'], shape, file);
        shape.dataOutputs = dataFunctions(code, shape, file);
        source.shapes.push(shape);
    }
    return source;
}


//-------------------------------------------------
// the library
//-------------------------------------------------

const library = new Map();      //file name (no folder, no .glsl) -> its source
export const catalogue = new Map();   //shape name -> shape

for(const [path, src] of Object.entries(RAW)){
    const file = path.replace(/^(\.\.\/)+/, '');
    const source = readFile(file, src, everywhere.has(file));
    library.set(file.split('/').pop().replace(/\.glsl$/, ''), source);
    for(const shape of source.shapes){
        // Name the regions in JS. GLSL names the surfaces it intersects.
        const name = shape.stem === 'sphere' ? 'ball' : shape.stem === 'plane' ? 'halfSpace' : shape.stem;
        const before = catalogue.get(name);
        if(before) throw new Error(`scenegen: the shape '${name}' is in both ${before.source.file} and ${file}`);
        catalogue.set(name, shape);
    }
}

//a library file by its name: for code that needs one pasted in without naming a shape
export const libraryFile = (name) => library.get(name);

//the library files a piece of GLSL calls into. a file is known by the names
//it defines that start with its own name or with one of its shapes' names
//(bottleCavity, bottle_solid, filledBottleDistance): the names a caller
//would use. files every shader has already are left out
function filesNamedIn(text){
    const words = new Set(noComments(text).match(/[A-Za-z_]\w*/g) ?? []);
    const found = [];
    for(const [name, source] of library){
        if(source.vocabulary) continue;
        const starts = [name, ...source.shapes.map(s => s.stem)];
        const defined = [...noComments(source.src).matchAll(/\b\w+\s+(\w+)\s*\(/g)].map(m => m[1]);
        if(defined.some(d => starts.some(s => d.startsWith(s)) && words.has(d))) found.push(source);
    }
    return found;
}


//-------------------------------------------------
// builders
//-------------------------------------------------

//shape -> a function of its named parameters, returning {entry, values}.
//shapes.js turns that into a shape
export function shapeBuilder(shape, name = shape.stem){
    const names = shape.params.map(p => p.name);
    return (values = {}) => {
        for(const key of Object.keys(values)){
            if(!names.includes(key)) throw new Error(`scenegen: ${name}: no parameter '${key}' (it takes: ${names.join(', ')})`);
        }
        for(const param of names){
            if(values[param] === undefined) throw new Error(`scenegen: ${name}: missing parameter '${param}'`);
        }
        return {entry: shape, values};
    };
}

//the shapes in a file kept beside a scene (imported with ?raw), by name.
//library files it calls into come with it
export function shapes(src){
    const source = readFile('(the scene)', src, false);
    if(!source.shapes.length){
        throw new Error('scenegen: shapes(source): found no shape — it needs a function float <name>Distance(vec3 p, ...)');
    }
    source.file  = `(the scene) ${source.shapes.map(s => s.stem).join(', ')}`;
    source.needs = filesNamedIn(src);
    return Object.fromEntries(source.shapes.map(shape => [shape.stem, shapeBuilder(shape)]));
}


//what the parser found, for `npm run gen -- --catalogue`
export function catalogueInfo(){
    return [...catalogue].map(([name, s]) =>
        `${name}(${s.params.map(p => p.name).join(', ')})`
        + (s.regions ? ` -> ${s.regions.join(', ')}` : '')
        + (s.trace ? ' [trace]' : '') + (s.bound ? ' [bound]' : '')
    ).join('\n');
}
