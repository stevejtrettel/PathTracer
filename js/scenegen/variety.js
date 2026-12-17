//-------------------------------------------------
// VARIETIES — a shape from an equation
//
// A surface draws F = level. A solid fills F < level. The default level is zero.
//
//     varieties.kummer({view: 'affine', params: {muSqr: 1.5}})
//     tangle({params: {c}})   // from const {tangle} = formulas(source)
//     variety('x^3 + y^3 + z^3 - 3*a*x*y*z', {params: {a}})
//
// a formula is plain float GLSL: float name(float x, float y, float z, ...).
// it is never compiled as it stands. equations.js translates it into GLSL
// that gives the value and the gradient together, and the distance to the
// surface is estimated from those two (glsl/library/shapes/variety.glsl).
//
//   params    a value for each parameter of the formula after x, y, z: a number
//             or a knob. a formula in a file may give defaults:
//                 //@default kummer.muSqr 1.5
//   view      a formula in x, y, z, w is homogeneous: a surface in projective
//             space. 'stereo' (the default) shows all of it, drawn on the
//             3-sphere and projected; 'affine' shows the part where w = 1.
//             a formula in x, y, z has only the affine view
//
// in place of a formula, glsl`...` gives the body of
// vec4 data(vec3 p) directly: it returns vec4(gradient, value).
//
// Use clip: to show only part of a variety. The equation alone is enough
// to draw it, whether its zero set is bounded or unbounded.
//-------------------------------------------------

import {isGlsl, bodyText, indent, lit} from './glsl.js';
import {fail, take} from './check.js';
import {Shape} from './shapes.js';
import {parseEquation, parseFunctions, checkParams, emitEquation, emitFunctions, emitJet} from './equations.js';


//-------------------------------------------------
// formulas
//-------------------------------------------------

//equations.js says what is wrong with a formula; this adds which one
function reading(where, read){
    try{ return read(); }
    catch(e){ fail(`${where}: ${e.message}`); }
}

//every formula in a source, by name. `shared` says where its translation is
//written: once for the scene, ahead of the objects (a library formula), or in
//front of the first object that uses it (one of the scene's own)
function read(src, from, shared){
    const defaults = Object.create(null);
    for(const m of src.matchAll(/^\s*\/\/@default\s+(\w+)\.(\w+)\s+(-?[\d.eE+]+)\s*$/gm)){
        (defaults[m[1]] ??= {})[m[2]] = parseFloat(m[3]);
    }
    const functions = reading(from, () => parseFunctions(src));
    const formulas = Object.create(null);
    for(const f of functions.values()){
        formulas[f.name] = {
            name: f.name, arity: f.arity,
            params: f.trailing.map(t => t.name),
            defaults: defaults[f.name] ?? {},
            src, from, shared, definition: f,
        };
    }
    return formulas;
}

//the formulas in glsl/library/shapes/varieties/
const FILES = import.meta.glob('../../glsl/library/shapes/varieties/*.glsl', {query: '?raw', import: 'default', eager: true});

const library = Object.create(null);
for(const [path, src] of Object.entries(FILES)){
    for(const f of Object.values(read(src, path.replace(/^(\.\.\/)+/, ''), true))){
        if(library[f.name]) fail(`the formula '${f.name}' is in both ${library[f.name].from} and ${f.from}`);
        library[f.name] = f;
    }
}

//A formula's source and defaults stay private to its shape constructor.
function constructors(definitions){
    const shapes = Object.create(null);
    for(const f of Object.values(definitions)){
        shapes[f.name] = options => formulaShape(f, options);
    }
    return shapes;
}

export const varieties = constructors(library);

//the formulas in a GLSL file kept beside a scene:
//    const {tangle} = formulas(source);
export function formulas(source){
    if(typeof source !== 'string') fail('formulas(source): needs the text of a GLSL file. Import the file with ?raw.');
    return constructors(read(source, 'formulas(source)', false));
}

//for `npm run gen -- --catalogue`
export function varietiesInfo(){
    const lines = ['formulas — varieties.<name>({view, params, level}):'];
    for(const file of [...new Set(Object.values(library).map(f => f.from))].sort()){
        lines.push(`  ${file}`);
        for(const f of Object.values(library).filter(f => f.from === file).sort((a, b) => a.name.localeCompare(b.name))){
            const params = f.params.map(p => p + (p in f.defaults ? ` = ${f.defaults[p]}` : '')).join(', ');
            lines.push(`    ${f.name}${params ? `(${params})` : ''}${f.arity === 4 ? '   (x, y, z, w: stereo or affine)' : ''}`);
        }
    }
    return lines.join('\n');
}


//-------------------------------------------------
// the shape
//-------------------------------------------------

//The equation translator needs each parameter as a GLSL expression.
function parameterRefs(where, formula, params){
    reading(where, () => checkParams(formula, params));
    const refs = {};
    for(const name of formula.params) refs[name] = lit('float', params[name]);
    return refs;
}

function formulaShape(f, options){
    const where = f.shared ? `varieties.${f.name}()` : `${f.name}()`;
    const {view, params, level} = take(where, options, {view: null, params: {}, level: 0});
    const as = viewOf(where, f.arity, view);
    const refs = parameterRefs(where, f, {...f.defaults, ...params});
    return varietyShape(params, level, {eq: f.definition, refs, view: as}, name => {
        const {wrapper, twin} = reading(where, () => emitFunctions({name, src: f.src, formula: f.name, refs, view: as}));
        return {text: wrapper, formula: {name: f.name, text: twin, from: f.from, shared: f.shared}};
    });
}

export function variety(source, options){
    const {view, params, level} = take('variety()', options, {view: null, params: {}, level: 0});
    if(isGlsl(source)){
        if(view !== null) fail(`variety(): view does not apply to a body written as glsl\`...\`: it does its own arithmetic`);
        const body = bodyText(source);
        return varietyShape(source, level, null, name => ({text: `//written in the scene: returns vec4(gradient, value)\nvec4 ${name}(vec3 p){\n${indent(body, 4)}\n}`}));
    }
    if(typeof source !== 'string') fail('variety(): expected an equation string or a GLSL body. Call named formulas directly, e.g. varieties.kummer().');
    const eq = reading('variety()', () => parseEquation(source));
    const as = viewOf('variety()', eq.arity, view);
    const refs = parameterRefs('variety()', eq, params);
    return varietyShape(params, level, {eq, refs, view: as}, name => ({
        text: reading('variety()', () => emitEquation({name, src: source, refs, view: as})),
    }));
}

function varietyShape(args, level, jetSpec, writeData){
    if(!Number.isFinite(level) && !(level?.__knob && level.type === 'float')){
        fail('variety level must be a number or a float knob');
    }
    const shift = level === 0 ? '' : ` - vec4(0.0, 0.0, 0.0, ${lit('float',level)})`;
    const field = (b, p) => `${b.dataFor(writeData)}(${p})${shift}`;
    // The existing per-object writer also caches the second-order evaluator.
    const writeJet = name => {
        if(!jetSpec) fail('geometryData needs a parsed variety formula or equation');
        return {text: emitJet({name, ...jetSpec})};
    };
    return new Shape({
        args: [args, level],
        data: [{name: 'geometryData', type: 'SurfaceGeometry',
            call: (q, dataFor, scale = '1.0') => `implicitGeometry(${dataFor(writeJet)}(${q}), ${scale})`}],
        dist: (b, p) => `varietyDistance(${field(b, p)})`,
        shellField: (inward, outward) => (b, p) =>
            `varietyShell(${field(b, p)}, ${inward}, ${outward})`,
    });
}

//a formula in x, y, z has only the affine view. one in x, y, z, w has both
function viewOf(where, arity, view){
    if(view !== null && view !== 'stereo' && view !== 'affine'){
        fail(`${where}: view is 'affine' or 'stereo', not ${JSON.stringify(view)}`);
    }
    if(arity === 3 && view === 'stereo'){
        fail(`${where}: the stereo view needs a formula in x, y, z, w`);
    }
    return view ?? (arity === 4 ? 'stereo' : 'affine');
}
