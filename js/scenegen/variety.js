//-------------------------------------------------
// VARIETIES — a shape from an equation
//
// the surface is where a polynomial is zero. as a solid it fills the region
// where the polynomial is negative; as a surface it draws the zero set.
//
//     variety(varieties.kummer, {scale, view, params})     a formula from glsl/shapes/varieties/
//     variety(formulas(source).tangle, {...})              a formula from a GLSL file kept
//                                                          beside the scene (imported with ?raw)
//     variety('x^3 + y^3 + z^3 - 3*a*x*y*z', {params: {a}})    one written in place
//
// a formula is plain float GLSL: float name(float x, float y, float z, ...).
// it is never compiled as it stands. equations.js translates it into GLSL
// that gives the value and the gradient together, and the distance to the
// surface is estimated from those two (glsl/shapes/variety.glsl).
//
//   scale     the formula is asked at scale*q, so a larger scale is a smaller surface
//   params    a value for each parameter of the formula after x, y, z: a number
//             or a knob. a formula in a file may give defaults:
//                 //@default kummer.mu 1.3
//   view      a formula in x, y, z, w is homogeneous: a surface in projective
//             space. 'stereo' (the default) shows all of it, drawn on the
//             3-sphere and projected; 'affine' shows the part where w = 1.
//             a formula in x, y, z has only the affine view
//
// in place of a formula, glsl`...` gives the body of
// vec4 data(vec3 p) directly: it returns vec4(gradient, value).
//
// a variety needs a finite domain. Use clip:, intersect it with a bounded
// shape, or give the object a bound.
//-------------------------------------------------

import {isGlsl, bodyText, indent, lit} from './glsl.js';
import {fail, take} from './check.js';
import {Shape} from './shapes.js';
import {libraryFile} from './catalogue.js';
import {parseEquation, parseFunctions, checkParams, emitEquation, emitFunctions} from './equations.js';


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
    const defaults = {};
    for(const m of src.matchAll(/^\s*\/\/@default\s+(\w+)\.(\w+)\s+(-?[\d.eE+]+)\s*$/gm)){
        (defaults[m[1]] ??= {})[m[2]] = parseFloat(m[3]);
    }
    const functions = reading(from, () => parseFunctions(src));
    const formulas = {};
    for(const f of functions.values()){
        formulas[f.name] = {
            __formula: true, name: f.name, arity: f.arity,
            params: f.trailing.map(t => t.name),
            defaults: defaults[f.name] ?? {},
            src, from, shared,
        };
    }
    return formulas;
}

//the formulas in glsl/shapes/varieties/
const FILES = import.meta.glob('../../glsl/shapes/varieties/*.glsl', {query: '?raw', import: 'default', eager: true});

export const varieties = {};
for(const [path, src] of Object.entries(FILES)){
    for(const f of Object.values(read(src, path.replace(/^(\.\.\/)+/, ''), true))){
        if(varieties[f.name]) fail(`the formula '${f.name}' is in both ${varieties[f.name].from} and ${f.from}`);
        varieties[f.name] = f;
    }
}

//the formulas in a GLSL file kept beside a scene:
//    const {tangle} = formulas(source);
export function formulas(source){
    if(typeof source !== 'string') fail('formulas(source): needs the text of a GLSL file. Import the file with ?raw.');
    return read(source, 'formulas(source)', false);
}

//for `npm run gen -- --catalogue`
export function varietiesInfo(){
    const lines = ['formulas — variety(varieties.<name>, {scale, view, params}):'];
    for(const file of [...new Set(Object.values(varieties).map(f => f.from))].sort()){
        lines.push(`  ${file}`);
        for(const f of Object.values(varieties).filter(f => f.from === file).sort((a, b) => a.name.localeCompare(b.name))){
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

export function variety(source, options){
    const {scale, view, params} = take('variety()', options, {scale: 1.0, view: null, params: {}});
    const positive = scale?.__knob
        ? scale.type === 'float' && scale.min > 0
        : typeof scale === 'number' && scale > 0;
    if(!positive){
        fail(`variety(): scale is a number greater than 0, or a float knob whose min is greater than 0 (the distance is divided by it)`);
    }

    //how to write the function that gives vec4(gradient, value) at a point,
    //under the name it is given. what can be checked is checked now
    let writeData;
    if(isGlsl(source)){
        if(view !== null) fail(`variety(): view does not apply to a body written as glsl\`...\`: it does its own arithmetic`);
        const body = bodyText(source);
        writeData = (name) => ({text: `//written in the scene: returns vec4(gradient, value)\nvec4 ${name}(vec3 p){\n${indent(body, 4)}\n}`});
    }
    else if(typeof source === 'string'){
        const eq = reading('variety()', () => parseEquation(source));
        const as = viewOf('the equation', eq.arity, view);
        const refs = parameterRefs('variety()', eq, params);
        writeData = (name) => ({text: reading('variety()', () => emitEquation({name, src: source, refs, view: as}))});
    }
    else if(source && source.__formula){
        const f = source, where = `variety(${f.name})`, given = {...f.defaults, ...params};
        const as = viewOf(f.name, f.arity, view);
        const refs = parameterRefs(where, f, given);
        writeData = (name) => {
            const out = reading(where, () => emitFunctions({name, src: f.src, formula: f.name, refs, view: as}));
            return {text: out.wrapper, formula: {name: f.name, text: out.twin, from: f.from, shared: f.shared}};
        };
    }
    else fail(`variety(): needs a formula first — varieties.<name>, one from formulas(source), an equation as text, or a glsl\`...\` body`);

    //written once for each object that uses it, in front of that object's sdf
    const key = {};
    const data = (owner) => owner.once(key, () => {
        const name = owner.fresh('data');
        const {text, formula} = writeData(name);
        if(formula) owner.function(formula);
        owner.define(text);
        return name;
    });
    //asked at scale*p. dividing by the scale again keeps the distance in the object's units
    const one = scale === 1, S = lit('float', scale);
    return new Shape({
        endless: true,
        uses: [libraryFile('dualNumbers'), libraryFile('variety')],
        dist: (b, p) => one ? `varietyDistance(${data(b.owner)}(${p}), 1.0)`
                            : `varietyDistance(${data(b.owner)}(${S}*${p}), ${S})`,
    });
}

//a formula in x, y, z has only the affine view. one in x, y, z, w has both
function viewOf(name, arity, view){
    if(arity === 3){
        if(view === 'stereo') fail(`variety(): the stereo view needs a formula in x, y, z, w, and ${name} is in x, y, z`);
        if(view !== null && view !== 'affine') fail(`variety(): view is 'affine' or 'stereo', not ${JSON.stringify(view)}`);
        return 'affine';
    }
    if(view !== null && view !== 'stereo' && view !== 'affine') fail(`variety(): view is 'affine' or 'stereo', not ${JSON.stringify(view)}`);
    return view ?? 'stereo';
}
