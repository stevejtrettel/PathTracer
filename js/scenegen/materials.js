// A material has Surface and Medium records plus an optional bump. Presets fill
// in fields, choose() selects a material, and a scene can also supply the
// entire GLSL function body. All three end up in material_<name>.

import {withoutComments} from './readGLSL.js';
import model from '../../glsl/tracer/interact/material.glsl?raw';
import {dependencies, inputs} from './declare.js';
import {lit, isGlsl, resolveGlsl, bodyText, indent, glsl} from './glsl.js';
import {fail, take, REQUIRED} from './check.js';


// Read the field types and their order straight from the tracer.
function structFields(name){
    const m = withoutComments(model).match(new RegExp(`struct\\s+${name}\\s*\\{([^}]*)\\}`));
    if(!m) fail(`cannot find 'struct ${name}' in glsl/tracer/interact/material.glsl`);
    const types = {};
    for(const [, type, field] of m[1].matchAll(/\b(float|int|bool|vec[234])\s+(\w+)\s*;/g)){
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

// Bump is evaluated at the hit. It never needs the bounds of a geometry field.
function readBump(spec){
    if(spec === null || spec === 0) return null;
    const {pattern, depth} = take('material() bump', spec, {pattern: REQUIRED, depth: REQUIRED});
    if(!isGlsl(pattern) && !(pattern?.__field && pattern.type === 'float')){
        fail('material(): bump needs a scalar field or GLSL height expression');
    }
    if(!Number.isFinite(depth) && !depth?.__knob && !isGlsl(depth)) fail('material(): invalid bump depth');
    lit('float', depth);
    return depth === 0 ? null : {pattern, depth};
}

// Edit a fresh record at every leaf, including the fallback of a choice.
// The placement of .where() determines which finishes receive later edits.
function edit(value, change){
    if(value?.cases){
        const pairs = value.cases.map(([mask, branch]) => [mask, edit(branch, change)]);
        return choose(...pairs, edit(value.otherwise, change));
    }
    if(!value || (!value.surface && !value.medium)){
        fail('Cannot edit a hand-written GLSL material. Edit its shader body directly.');
    }
    const next = material(value);
    change(next);
    return next;
}

// The two shader structs both call their emission field "emit".
const {emit: glow, ...interior} = MEDIUM;
const properties = {...SURFACE, ...interior, glow};
const propertyKeys = new Set([...Object.keys(properties), 'bump', 'tint', 'depth']);

function setProperties(next, patch, caller = '.with()'){
    if(patch.tint !== undefined){
        if(patch.absorb !== undefined) fail(`${caller}: choose tint or absorb, not both`);
        next.medium.absorb = absorbFor(patch.tint, patch.depth);
    }else if(patch.depth !== undefined){
        fail(`${caller}: depth needs a tint`);
    }
    for(const [key, value] of Object.entries(patch)){
        if(!propertyKeys.has(key)) fail(`${caller}: unknown material property '${key}'.`);
        if(value === undefined) continue; // Omitted preset options keep the tracer defaults.
        if(key === 'tint' || key === 'depth') continue;
        if(key === 'bump'){
            next.bumpMap = readBump(value);
            continue;
        }
        lit(properties[key], value);
        if(Object.hasOwn(SURFACE, key)) next.surface[key] = value;
        else next.medium[key === 'glow' ? 'emit' : key] = value;
    }
}

function withProperties(patch){
    if(!patch || typeof patch !== 'object' || Array.isArray(patch)){
        fail('.with(): expected a material options object.');
    }
    for(const [key, value] of Object.entries(patch)){
        if(value === undefined) fail(`.with(): missing value for '${key}'.`);
    }
    return edit(this, next => setProperties(next, patch));
}

function transparent(options){
    return edit(this, next => {
        const {ior} = take('.transparent()', options, {ior: next.medium.ior ?? 1.5});
        delete next.medium.meanFreePath;
        delete next.medium.scatter;
        setProperties(next, {transmit: 1, ior});
    });
}

function subsurface(options){
    return edit(this, next => {
        const {surface, medium} = next;
        // Turn on transmission and scattering when previously disabled.
        // Options supplied on this call always win, including a literal zero.
        setProperties(next, take('.subsurface()', options, {
            transmit: surface.transmit || 1,
            ior: medium.ior ?? 1.4,
            meanFreePath: medium.meanFreePath || 0.1,
            scatter: medium.scatter ?? 1,
        }));
    });
}

function opaque(options){
    take('.opaque()', options, {});
    return edit(this, next => {
        next.surface.transmit = 0;
        next.medium = {};
    });
}

function absorption(options){
    const {tint, depth} = take('.absorption()', options, {tint: REQUIRED, depth: 1});
    return this.absorb(absorbFor(tint, depth));
}

// Non-enumerable methods stay out of object spreads, JSON and the dependency walk.
const methods = {where, with: withProperties, transparent, subsurface, opaque, absorption};
for(const key of [...Object.keys(properties), 'bump']){
    methods[key] = function(value){ return this.with({[key]: value}); };
}
const descriptors = Object.fromEntries(Object.entries(methods).map(([key, value]) => [key, {value}]));

function withMethods(record){
    return Object.defineProperties(record, descriptors);
}

// Newest mask wins. Prepend it to the existing first-match list so a
// long chain still emits a flat sequence of early returns.
function where(mask, replacement){
    if(mask?.__knob && mask.type === 'bool') mask = glsl`${mask}`;
    if(!isGlsl(mask)) fail('.where(): expected a boolean GLSL mask or a bool knob as the first argument.');
    if(!replacement || !(replacement.surface || replacement.medium || replacement.cases ||
                         isGlsl(replacement) || typeof replacement === 'string')){
        fail('.where(): expected a material as the second argument, such as metal() or walnut().');
    }
    const pair = [mask, replacement];
    return this.cases ? choose(pair, ...this.cases, this.otherwise) : choose(pair, this);
}

export function material(parts = {}){
    if(!parts || typeof parts !== 'object' || Array.isArray(parts) || parts.__knob){
        fail('material(): expected a material options object.');
    }
    if(!('surface' in parts || 'medium' in parts || 'bumpMap' in parts)){
        const {name = null, ...patch} = parts;
        const next = {surface: {}, medium: {}, name, bumpMap: null};
        setProperties(next, patch, 'material()');
        return withMethods(next);
    }
    // Keep the low-level record form separate so a property cannot be set twice.
    // Constructors accept bump. Returned records store it under bumpMap so
    // the .bump() method and object spread can coexist.
    const {surface, medium, name, bump, bumpMap} = take('material()', parts, {
        surface: {}, medium: {}, name: null, bump: undefined, bumpMap: null,
    });
    return withMethods({
        surface: fields('material() surface', surface, SURFACE),
        medium:  fields('material() medium', medium, MEDIUM),
        name, bumpMap: readBump(bump === undefined ? bumpMap : bump),
    });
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
    return withMethods({cases: args, otherwise});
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
        const {surface, medium, name, bumpMap: bump} = material(value);
        const index = isGlsl(medium.ior) ? resolveGlsl(medium.ior) : null;
        const flight = medium.meanFreePath;
        const scatters = typeof flight === 'number' ? flight > 0 : flight !== undefined;
        // The scattering walk follows straight rays, even in a graded medium.
        if(index && scatters){
            fail(`${where}: scattering cannot be combined with a graded index. Omit meanFreePath or use a constant ior.`);
        }
        return {
            surface, medium, name, bump,
            hasMedium: Object.keys(medium).length > 0,
            scatters, index,
            emits: surface.emit !== undefined,
        };
    }
    fail(`${where}: expected a material — matte({...}), glass({...}), material({...}), base.where(...) — or a glsl\`...\` body`
       + (typeof value === 'function' ? '. This is a function: call it.' : `, not ${JSON.stringify(value)}`));
}

function readChoice(choice){
    const {cases, otherwise} = take('choose()', choice, {cases: [], otherwise: null});
    // Keep branches separate until the object's coordinate frame is known.
    const branches = [];
    let scatters = false, hasMedium = false, emits = false;
    for(const [condition, value] of [...cases, [null, otherwise]]){
        const branch = materialOf('choose()', value);
        if(branch.index) fail('.where(): a branch cannot have an index of refraction that varies from point to point. Give the whole region that material.');
        scatters ||= branch.scatters;
        hasMedium ||= branch.hasMedium;
        emits ||= branch.emits;
        branches.push({condition, branch});
    }
    return {[inputs]: dependencies(choice), branches, scatters, hasMedium, emits};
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

export function materialBody(m, writeBump, indexCall = null){
    if(m.body !== undefined) return m.body;
    if(m.branches) return m.branches.map(({condition, branch}) => {
        const body = materialBody(branch, writeBump);
        return condition ? `    if(${resolveGlsl(condition)}){\n${indent(body, 4)}\n    }` : body;
    }).join('\n');
    const pairs = [
        ...assignments('m.surface', SURFACE, m.surface),
        ...assignments('m.medium', MEDIUM, m.medium, indexCall),
    ];
    const comment = m.name ? `  //${m.name}` : '';
    return [
        ...(m.bump ? [writeBump(m.bump)] : []),
        `    Material m = defaultMaterial();${comment}`,
        ...lines(pairs),
        '    return m;',
    ].join('\n');
}

// Absorption per unit length that gives the requested tint after depth.
export function absorbFor(tint, depth = 1){
    lit('vec3', tint);
    if(Array.isArray(tint) && tint.some(x => x < 0 || x > 1)){
        fail('absorbFor(): tint needs linear RGB values between 0 and 1');
    }
    lit('float', depth);
    if((typeof depth === 'number' && depth <= 0) || (depth?.__knob && (depth.min <= 0 || depth.value <= 0))){
        fail('absorbFor(): depth must be positive throughout its range');
    }
    const units = depth?.type === 'int' ? glsl`float(${depth})` : depth;
    return glsl`absorbFor(${tint}, ${units})`;
}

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
        '  material({diffuse, roughness, gloss, ...}) uses the same properties as .with().',
        '  Low level: material({surface: {...}, medium: {...}, bump: {pattern, depth}, name})',
        '  base.with({...}) or base.roughness(value), etc. Return a new material.',
        '  Chainable properties: ' + Object.keys(properties).join(', '),
        '  base.transparent({ior})  base.subsurface({transmit, ior, meanFreePath, scatter})',
        '  base.absorption({tint, depth})  base.bump({pattern, depth})  base.opaque()',
        '  base.where(mask, replacement)  (last matching mask wins)',
        '  absorbFor(tint, depth)',
        '',
        '  glass({tint, depth}) or subsurface({tint, depth, meanFreePath})',
        '  tint is linear RGB remaining after depth units (default 1).',
        '  Omit both for zero absorption or supply absorb directly.',
    ].join('\n');
}
