//-------------------------------------------------
// MATERIALS
//
// there is one material model (glsl/tracer/interact/material.glsl): a Surface
// and the Medium inside it. a material is a set of values for its fields:
//
//     material({surf: {transmit: 1}, interior: {ior: 1.5, absorb: [0.2, 0.1, 0.0]}})
//
// the field names are the model's own, so a scene and its GLSL use the same
// words. every named material (matte, glass, wax, ...) is a function in
// js/presets/materials.js that calls material(). a material is changed by a
// method, which returns a new one:
//
//     subsurface({...}).withSurface({roughness: 0.45}).named('wax')
//
// two more things can stand where a material goes:
//
//     choose([condition, material], ..., material)     one of several, by a condition
//     glsl`...`                                        a body written in the scene
//
// all three write themselves. this is everything the scene writer (emit.js)
// asks of one:
//
//     write(index)    the body of its GLSL function: it makes a Material and returns it
//     scatters        might light scatter inside it? then the walk through an
//                     interior is compiled in (trace/mediumWalk.glsl)
//     index           its index of refraction, when that is an expression of
//                     the point. light then bends inside it, and the index
//                     becomes a function of its own, whose call is handed back
//                     to write()
//     emits           its surface gives off light
//     hasInterior     it sets a field of the Medium inside. a sheet has no
//                     inside, so a face of one may not
//-------------------------------------------------

import {lit, isGlsl, resolveGlsl, bodyText, indent, glsl} from './glsl.js';
import {fail, take} from './check.js';


//the fields of the model, read from its own structs so there is no second
//list to keep in step: {name: GLSL type}, in the order they are declared
const MODEL = import.meta.glob('../../glsl/tracer/interact/material.glsl',
                              {query: '?raw', import: 'default', eager: true});

function structFields(src, name){
    const m = src.match(new RegExp(`struct\\s+${name}\\s*\\{([^}]*)\\}`));
    if(!m) fail(`cannot find 'struct ${name}' in glsl/tracer/interact/material.glsl`);
    const body = m[1].replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
    const types = {};
    for(const [, type, field] of body.matchAll(/\b(float|int|bool|vec[234])\s+(\w+)\s*;/g)){
        types[field] = type;
    }
    return types;
}

const SURFACE = structFields(Object.values(MODEL)[0], 'Surface');
const MEDIUM  = structFields(Object.values(MODEL)[0], 'Medium');

//the fields given, checked against the model's. one left undefined is not set
function fields(where, given, model){
    const defaults = {};
    for(const field of Object.keys(model)) defaults[field] = undefined;
    const values = take(where, given, defaults);
    for(const field of Object.keys(values)){
        if(values[field] === undefined) delete values[field];
    }
    return values;
}

//[`m.surf.x`, value] for each field that is set, in the model's order
function assign(to, model, values){
    const pairs = [];
    for(const [field, type] of Object.entries(model)){
        if(values[field] === undefined) continue;
        pairs.push([`${to}.${field}`, lit(type, values[field])]);
    }
    return pairs;
}

//those as lines, `m.surf.x = value;`, with the = signs in one column
function lines(pairs){
    const width = Math.max(...pairs.map(([name]) => name.length));
    return pairs.map(([name, value]) => `    ${name.padEnd(width)} = ${value};`);
}


//-------------------------------------------------
// a material: values for the model's fields
//-------------------------------------------------

//anything that can stand where a material goes
class Material{
    //the same material with some fields of its surface, or of its interior, set anew
    withSurface(set){  return this.changed('.withSurface()', 'surf', fields('.withSurface()', set, SURFACE)); }
    withInterior(set){ return this.changed('.withInterior()', 'interior', fields('.withInterior()', set, MEDIUM)); }

    //its name, written as a comment in the GLSL
    named(){ fail(`.named(): only a material made of fields takes a name`); }
}

class Values extends Material{
    constructor(surf, interior, name = null){ super(); Object.assign(this, {surf, interior, name}); }

    changed(where, part, set){
        let surface = this.surf;
        let interior = this.interior;
        if(part === 'surf') surface = {...surface, ...set};
        else interior = {...interior, ...set};
        return new Values(surface, interior, this.name);
    }
    named(name){ return new Values(this.surf, this.interior, name); }

    get scatters(){    return this.interior.meanFreePath !== undefined; }
    get emits(){       return this.surf.emit !== undefined; }
    get index(){       return isGlsl(this.interior.ior) ? resolveGlsl(this.interior.ior) : null; }
    get hasInterior(){ return Object.keys(this.interior).length > 0; }

    write(index = null){
        //the call of its index function stands where the expression was
        const interior = index ? {...this.interior, ior: glsl([index])} : this.interior;
        const pairs = [
            ...assign('m.surf', SURFACE, this.surf),
            ...assign('m.interior', MEDIUM, interior),
        ];
        const comment = this.name ? `  //${this.name}` : '';
        return [
            `    Material m = defaultMaterial();${comment}`,
            ...lines(pairs),
            '    return m;',
        ].join('\n');
    }
}

//a material from the model's fields. everything named is built on this
export function material(parts){
    const {surf, interior} = take('material()', parts, {surf: {}, interior: {}});
    return new Values(fields('material() surf', surf, SURFACE), fields('material() interior', interior, MEDIUM));
}


//-------------------------------------------------
// one of several materials, by a condition
//-------------------------------------------------
//
//    choose([glsl`faceData == ROOM_CEILING`, light({...})],
//           [glsl`faceData == ROOM_FLOOR`,   matte({...})],
//           matte({...}))                       //the last one: none of the above
//
// each condition is a glsl`` bool expression. it may read q (the local point)
// and what the shape says about it (faceData, cellData, ...). the first that
// holds picks its material. written as a plain chain of ifs.
//
// a branch may be glass or subsurface: when the object is the far side of a
// hit, the tracer reads the interior from this same function, so both follow
// the same conditions. a branch may not bend light (an index that is an
// expression): where light bends is decided for a whole region.

class Choice extends Material{
    constructor(cases, otherwise){ super(); Object.assign(this, {cases, otherwise}); }

    get branches(){ return [...this.cases.map(c => c.material), this.otherwise]; }

    //a change is made to every branch
    changed(where, part, set){
        const cases = [];
        for(const {condition, material} of this.cases){
            cases.push({condition, material: material.changed(where, part, set)});
        }
        return new Choice(cases, this.otherwise.changed(where, part, set));
    }

    get scatters(){    return this.branches.some(m => m.scatters); }
    get emits(){       return false; }      //which branch a point has is not known ahead
    get index(){       return null; }
    get hasInterior(){ return this.branches.some(m => m.hasInterior); }

    write(){
        const blocks = [];
        for(const {condition, material} of this.cases){
            const body = indent(material.write(), 4);
            blocks.push(`    if(${resolveGlsl(condition)}){\n${body}\n    }`);
        }
        blocks.push(this.otherwise.write());
        return blocks.join('\n');
    }
}

export function choose(...args){
    const pairs = args.slice(0, -1), otherwise = args[args.length - 1];
    if(args.length < 2) fail('choose(): takes [condition, material] pairs and then one last material, for when no condition holds');
    pairs.forEach((c, i) => {
        if(!Array.isArray(c) || c.length !== 2 || !isGlsl(c[0])) fail(`choose(): argument ${i + 1} must be a [glsl\`condition\`, material] pair`);
    });
    if(Array.isArray(otherwise)) fail('choose(): the last argument is the material for when no condition holds, not a pair');
    const cases = pairs.map(([condition, m]) => ({condition, material: materialOf('choose()', m)}));
    const choice = new Choice(cases, materialOf('choose()', otherwise));
    if(choice.branches.some(m => m.index)){
        fail('choose(): a branch cannot have an index of refraction that varies from point to point. '
           + 'Light bending is decided for a whole region: give the object that material on its own.');
    }
    return choice;
}


//-------------------------------------------------
// a body written in the scene
//-------------------------------------------------

class Written extends Material{
    constructor(body){ super(); this.body = bodyText(body); }

    changed(where){ fail(`${where}: a material written as glsl\`...\` has no fields to change. Change its GLSL.`); }

    get scatters(){    return true; }       //it cannot be read, so it is assumed it might
    get emits(){       return false; }
    get index(){       return null; }
    get hasInterior(){ return false; }

    write(){ return indent(this.body, 4); }
}

//what was given where a material goes: a material, or a body to make one of
export function materialOf(where, x){
    if(x instanceof Material) return x;
    if(isGlsl(x) || typeof x === 'string') return new Written(x);
    fail(`${where}: expected a material — matte({...}), glass({...}), material({...}), choose(...) — or a glsl\`...\` body`
       + (typeof x === 'function' ? '. This is a function: call it.' : `, not ${JSON.stringify(x)}`));
}


//-------------------------------------------------
// beside materials
//-------------------------------------------------

//the absorption that shows `tint` after `depth` of travel. the arithmetic is
//the GLSL function's of the same name
export const absorbFor = (tint, depth) => glsl`absorbFor(${tint}, ${depth})`;

//fog: the Medium of the open air, for a scene's `ambient:`
export function ambientMedium(given){
    const set = fields('ambient', given, MEDIUM);
    if(!Object.keys(set).length) fail(`ambient: needs at least one field of the Medium (it takes: ${Object.keys(MEDIUM).join(', ')})`);
    return `Medium ambientMedium(){\n    Medium m = defaultMedium();\n${lines(assign('m', MEDIUM, set)).join('\n')}\n    return m;\n}`;
}

//for `npm run gen -- --materials`
export function materialInfo(){
    return [
        'the material model (glsl/tracer/interact/material.glsl):',
        '  Surface: ' + Object.keys(SURFACE).join(', '),
        '  Medium:  ' + Object.keys(MEDIUM).join(', '),
        '',
        '  material({surf: {...}, interior: {...}})      a material from those fields',
        '  .withSurface({...})  .withInterior({...})     the same one, with some fields set anew',
        '  .named(name)                                  its name, as a comment in the GLSL',
        '  choose([condition, material], ..., material)  one of several',
        '  absorbFor(tint, depth)                        an absorb that shows tint after depth',
    ].join('\n');
}
