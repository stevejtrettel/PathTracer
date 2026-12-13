// A material is a pair of records matching the GLSL structs. Presets fill
// in fields, choose() selects a material, and a scene can also supply the
// entire GLSL function body. All three end up in material_<name>.

import model from '../../glsl/tracer/interact/material.glsl?raw';
import {dependencies, inputs} from './declare.js';
import {lit, isGlsl, resolveGlsl, bodyText, indent, glsl} from './glsl.js';
import {fail, take} from './check.js';


// Read the field types and their order straight from the tracer.
function structFields(name){
    const m = model.match(new RegExp(`struct\\s+${name}\\s*\\{([^}]*)\\}`));
    if(!m) fail(`cannot find 'struct ${name}' in glsl/tracer/interact/material.glsl`);
    const body = m[1].replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
    const types = {};
    for(const [, type, field] of body.matchAll(/\b(float|int|bool|vec[234])\s+(\w+)\s*;/g)){
        types[field] = type;
    }
    return types;
}

const SURFACE = structFields('Surface');
const MEDIUM  = structFields('Medium');

// Omitted fields keep their GLSL defaults.
function fields(where, given, types){
    const defaults = Object.fromEntries(Object.keys(types).map(key => [key, undefined]));
    const values = take(where, given, defaults);
    for(const key of Object.keys(values)){
        if(values[key] === undefined) delete values[key];
    }
    return values;
}

export function material(parts){
    const {surface, medium, name} = take('material()', parts, {surface: {}, medium: {}, name: null});
    return {
        surface: fields('material() surface', surface, SURFACE),
        medium:  fields('material() medium', medium, MEDIUM),
        name,
    };
}

// choose([condition, material], ..., otherwise). The first match wins.
export function choose(...args){
    const otherwise = args.pop();
    if(!args.length) fail('choose(): takes [condition, material] pairs and then one last material, for when no condition holds');
    for(const [i, pair] of args.entries()){
        if(!Array.isArray(pair) || pair.length !== 2 || !isGlsl(pair[0])){
            fail(`choose(): argument ${i + 1} must be a [glsl\`condition\`, material] pair`);
        }
    }
    if(Array.isArray(otherwise)) fail('choose(): the last argument is the material for when no condition holds, not a pair');
    return {cases: args, otherwise};
}

// Read the material when the object is built. Only a whole region can
// have a varying index, since the tracer follows it between surface hits.
export function materialOf(where, value){
    if(isGlsl(value) || typeof value === 'string'){
        // Handwritten GLSL might set meanFreePath.
        return {[inputs]: dependencies(value), body: indent(bodyText(value), 4), scatters: true};
    }
    if(value?.cases) return readChoice(value);
    if(value?.surface || value?.medium){
        const {surface, medium, name} = material(value);
        const index = isGlsl(medium.ior) ? resolveGlsl(medium.ior) : null;
        const flight = medium.meanFreePath;
        const scatters = typeof flight === 'number' ? flight > 0 : flight !== undefined;
        // The scattering walk follows straight rays, even in a graded medium.
        if(index && scatters){
            fail(`${where}: scattering cannot be combined with a graded index. Omit meanFreePath or use a constant ior.`);
        }
        return {
            surface, medium, name,
            hasMedium: Object.keys(medium).length > 0,
            scatters, index,
            emits: surface.emit !== undefined,
        };
    }
    fail(`${where}: expected a material — matte({...}), glass({...}), material({...}), choose(...) — or a glsl\`...\` body`
       + (typeof value === 'function' ? '. This is a function: call it.' : `, not ${JSON.stringify(value)}`));
}

function readChoice(choice){
    const {cases, otherwise} = take('choose()', choice, {cases: [], otherwise: null});
    const blocks = [];
    let scatters = false, hasMedium = false;
    for(const [condition, value] of [...cases, [null, otherwise]]){
        const branch = materialOf('choose()', value);
        if(branch.index) fail('choose(): a branch cannot have an index of refraction that varies from point to point. Give the whole region that material.');
        scatters ||= branch.scatters;
        hasMedium ||= branch.hasMedium;
        const body = materialBody(branch);
        blocks.push(condition ? `    if(${resolveGlsl(condition)}){\n${indent(body, 4)}\n    }` : body);
    }
    return {[inputs]: dependencies(choice), body: blocks.join('\n'), scatters, hasMedium};
}


// Write assignments in struct order, with the equals signs aligned.
function assignments(to, types, values, indexCall = null){
    const pairs = [];
    for(const [field, type] of Object.entries(types)){
        if(values[field] === undefined) continue;
        const text = field === 'ior' && indexCall ? indexCall : lit(type, values[field]);
        pairs.push([`${to}.${field}`, text]);
    }
    return pairs;
}

function lines(pairs){
    const width = Math.max(...pairs.map(([name]) => name.length));
    return pairs.map(([name, value]) => `    ${name.padEnd(width)} = ${value};`);
}

export function materialBody(m, indexCall = null){
    if(m.body !== undefined) return m.body;
    const pairs = [
        ...assignments('m.surface', SURFACE, m.surface),
        ...assignments('m.medium', MEDIUM, m.medium, indexCall),
    ];
    const comment = m.name ? `  //${m.name}` : '';
    return [
        `    Material m = defaultMaterial();${comment}`,
        ...lines(pairs),
        '    return m;',
    ].join('\n');
}

// Absorption per unit length that gives the requested tint after depth.
export const absorbFor = (tint, depth) => glsl`absorbFor(${tint}, ${depth})`;

// Fog uses the same Medium as the inside of a solid.
export function ambientMedium(given){
    const set = fields('ambient', given, MEDIUM);
    if(!Object.keys(set).length) fail(`ambient: needs at least one field of the Medium (it takes: ${Object.keys(MEDIUM).join(', ')})`);
    return `Medium ambientMedium(){\n    Medium m = defaultMedium();\n${lines(assignments('m', MEDIUM, set)).join('\n')}\n    return m;\n}`;
}

export function materialInfo(){
    return [
        'the material model (glsl/tracer/interact/material.glsl):',
        '  Surface: ' + Object.keys(SURFACE).join(', '),
        '  Medium:  ' + Object.keys(MEDIUM).join(', '),
        '',
        '  material({surface: {...}, medium: {...}, name})',
        '  choose([condition, material], ..., material)',
        '  absorbFor(tint, depth)',
        '',
        '  glass({tint, depth}) or subsurface({tint, depth, meanFreePath})',
        '  tint is linear RGB remaining after depth units (default 1).',
        '  Omit both for zero absorption or supply absorb directly.',
    ].join('\n');
}
