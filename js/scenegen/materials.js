// A material has Surface and Medium records plus an optional bump. Presets fill
// in fields, .where() selects a material, and a scene can also supply the
// entire GLSL function body. All three end up in material_<name>.

import {withoutComments} from './readGLSL.js';
import model from '../../glsl/tracer/interact/material.glsl?raw';
import {dependencies, inputs} from './declare.js';
import {lit, scalar, isGlsl, resolveGlsl, bodyText, indent, glsl} from './glsl.js';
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

// Check literals and slider limits here. A GLSL expression is up to the scene.
export function checkProperty(key, type, value){
    lit(type, value);
    if(type !== 'float' || isGlsl(value)) return;
    const low = value?.__knob ? Math.min(value.min, value.value) : value;
    const high = value?.__knob ? Math.max(value.max, value.value) : value;
    if(key === 'ior' && low <= 0) fail('material(): ior must be positive');
    if(key === 'meanFreePath' && low < 0) fail('material(): meanFreePath must be nonnegative');
    if(['gloss', 'roughness', 'transmit', 'scatter'].includes(key) && (low < 0 || high > 1)){
        fail(`material(): ${key} must stay between 0 and 1`);
    }
}

// Omitted fields keep their GLSL defaults.
function fields(where, given, types){
    const defaults = Object.fromEntries(Object.keys(types).map(key => [key, undefined]));
    const values = take(where, given, defaults);
    for(const key of Object.keys(values)){
        if(values[key] === undefined) delete values[key];
        else checkProperty(key, types[key], values[key]);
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

// The two shader structs both call their emission field "emit".
const {emit: glow, ...interior} = MEDIUM;
const properties = {...SURFACE, ...interior, glow};
const propertyKeys = new Set([...Object.keys(properties), 'bump', 'tint', 'depth']);

// Parse an edit once, even when it applies to several masked finishes.
function propertiesOf(patch, caller){
    const next = {surface: {}, medium: {}};
    if(patch.tint !== undefined){
        if(patch.absorb !== undefined) fail(`${caller}: choose tint or absorb, not both`);
        next.medium.absorb = absorbFor(patch.tint, patch.depth);
    }else if(patch.depth !== undefined){
        // Depth alone absorbs toward the material's own color.
        if(patch.absorb !== undefined) fail(`${caller}: choose depth or absorb, not both`);
        next.depth = patch.depth;
    }
    for(const [key, value] of Object.entries(patch)){
        if(!propertyKeys.has(key)) fail(`${caller}: unknown material property '${key}'.`);
        if(value === undefined){
            if(caller === '.with()') fail(`.with(): missing value for '${key}'.`);
            continue;
        }
        if(key === 'tint' || key === 'depth') continue;
        if(key === 'bump'){
            next.bump = readBump(value);
            continue;
        }
        checkProperty(key, properties[key], value);
        if(Object.hasOwn(SURFACE, key)) next.surface[key] = value;
        else next.medium[key === 'glow' ? 'emit' : key] = value;
    }
    return next;
}

function withProperties(patch){
    if(!patch || typeof patch !== 'object' || Array.isArray(patch)){
        fail('.with(): expected a material options object.');
    }
    return edit(this, propertiesOf(patch, '.with()'));
}

// A spread or a plain nested record needs validation. Presets already have it.
function asMaterial(value){
    return value.with === withProperties ? value : material(value);
}

// With depth and no tint, light inside fades toward the surface color.
function ownTint(surface, medium, depth, caller){
    if(depth === undefined) return medium;
    if(surface.diffuse === undefined) fail(`${caller}: depth needs a tint or a diffuse color`);
    return {...medium, absorb: absorbFor(surface.diffuse, depth)};
}

// A change after .where() applies to every finish, including the fallback.
function edit(value, patch){
    if(value?.cases){
        const cases = value.cases.map(([mask, branch]) => [mask, edit(branch, patch)]);
        return withMethods({cases, otherwise: edit(value.otherwise, patch)});
    }
    if(!value || (!value.surface && !value.medium)){
        fail('Cannot edit a hand-written GLSL material. Edit its shader body directly.');
    }
    const base = asMaterial(value);
    const surface = Object.keys(patch.surface).length ? {...base.surface, ...patch.surface} : base.surface;
    const medium = Object.keys(patch.medium).length ? {...base.medium, ...patch.medium} : base.medium;
    return withMethods({
        surface,
        medium: ownTint(surface, medium, patch.depth, '.with()'),
        name: base.name,
        bump: patch.bump === undefined ? base.bump : patch.bump,
    });
}

// Keep methods out of object spreads, JSON and the dependency walk.
function withMethods(record){
    if(record.surface){
        Object.freeze(record.surface);
        Object.freeze(record.medium);
        if(record.bump) Object.freeze(record.bump);
    }
    return Object.freeze(Object.defineProperties(record, {
        with: {value: withProperties},
        where: {value: where},
    }));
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
    const cases = [pair, ...(this.cases ?? [])];
    return withMethods({cases, otherwise: this.cases ? this.otherwise : this});
}

export function material(parts = {}){
    if(!parts || typeof parts !== 'object' || Array.isArray(parts) || parts.__knob){
        fail('material(): expected a material options object.');
    }
    if(!('surface' in parts || 'medium' in parts)){
        const {name = null, ...patch} = parts;
        const {surface, medium, depth, bump = null} = propertiesOf(patch, 'material()');
        return withMethods({surface, medium: ownTint(surface, medium, depth, 'material()'), name, bump});
    }
    // Reuse a surface and an interior independently, e.g. gold over porcelain.
    const {surface, medium, name, bump} = take('material()', parts, {
        surface: {}, medium: {}, name: null, bump: null,
    });
    return withMethods({
        surface: fields('material() surface', surface, SURFACE),
        medium:  fields('material() medium', medium, MEDIUM),
        name, bump: readBump(bump),
    });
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
        const base = asMaterial(value);
        const {surface, medium} = base;
        const index = isGlsl(medium.ior) ? resolveGlsl(medium.ior) : null;
        const flight = medium.meanFreePath;
        const scatters = typeof flight === 'number' ? flight > 0 : flight !== undefined;
        // The scattering walk follows straight rays, even in a graded medium.
        if(index && scatters){
            fail(`${where}: scattering cannot be combined with a graded index. Omit meanFreePath or use a constant ior.`);
        }
        return {
            ...base,
            hasMedium: Object.keys(medium).length > 0,
            scatters, index,
            emits: surface.emit !== undefined,
        };
    }
    fail(`${where}: expected a material — matte({...}), glass({...}), material({...}), base.where(...) — or a glsl\`...\` body`
       + (typeof value === 'function' ? '. This is a function: call it.' : `, not ${JSON.stringify(value)}`));
}

function readChoice(choice){
    const {cases, otherwise} = take('.where()', choice, {cases: [], otherwise: null});
    // Keep branches separate until the object's coordinate frame is known.
    const branches = [];
    let scatters = false, hasMedium = false, emits = false;
    for(const [condition, value] of [...cases, [null, otherwise]]){
        const branch = materialOf('.where()', value);
        if(branch.index) fail('.where(): a branch cannot have an index of refraction that varies from point to point. Give the whole region that material.');
        scatters ||= branch.scatters;
        hasMedium ||= branch.hasMedium;
        emits ||= branch.emits;
        branches.push({condition, branch});
    }
    return {branches, scatters, hasMedium, emits};
}


// Write assignments in struct order, with the equals signs aligned.
function assignments(to, types, values, indexCall = null, bind){
    const pairs = [];
    for(const [field, type] of Object.entries(types)){
        if(values[field] === undefined) continue;
        const text = field === 'ior' && indexCall ? indexCall : lit(type, values[field], bind);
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
    // Only recipe expressions explicitly named by their author become locals.
    // A separate scope per finish keeps unused branches and bump samples independent.
    const write = bind => [
        ...assignments('m.surface', SURFACE, m.surface, null, bind),
        ...assignments('m.medium', MEDIUM, m.medium, indexCall, bind),
    ];
    const {declarations, pairs} = materialLocals(write);
    const comment = m.name ? `  //${m.name}` : '';
    return [
        ...(m.bump ? [writeBump(m.bump)] : []),
        ...declarations,
        `    Material m = defaultMaterial();${comment}`,
        ...lines(pairs),
        '    return m;',
    ].join('\n');
}

// First emit plain expressions so a local can never shadow an existing name.
// Only finishes with named terms need a second pass.
function materialLocals(write){
    let hasLocals = false;
    const plain = write((_, text) => {
        hasLocals = true;
        return text;
    });
    const declarations = [];
    if(!hasLocals) return {declarations, pairs: plain};

    const used = new Set(plain.flat().join(' ').match(/\w+/g));
    const names = new Map();
    function bind({local, type}, expression){
        if(names.has(expression)) return names.get(expression);
        let name = local;
        for(let i = 2; used.has(name); ++i) name = local + i;
        used.add(name);
        names.set(expression, name);
        declarations.push(`    ${type} ${name} = ${expression};`);
        return name;
    }
    return {declarations, pairs: write(bind)};
}

// Absorption per unit length that gives the requested tint after depth.
export function absorbFor(tint, depth = 1){
    lit('vec3', tint);
    if(Array.isArray(tint) && tint.some(x => x < 0 || x > 1)){
        fail('absorbFor(): tint needs linear RGB values between 0 and 1');
    }
    const units = scalar(depth);
    if((typeof depth === 'number' && depth <= 0) || (depth?.__knob && (depth.min <= 0 || depth.value <= 0))){
        fail('absorbFor(): depth must be positive throughout its range');
    }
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
        '  base.with({...}) replaces only the listed properties. Use bump: null to remove relief.',
        '  Properties: ' + [...propertyKeys].join(', '),
        '  base.where(mask, replacement)  (last matching mask wins)',
        '  absorbFor(tint, depth)',
        '',
        '  glass({tint, depth}) or subsurface({tint, depth, meanFreePath})',
        '  tint is linear RGB remaining after depth units (default 1).',
        '  Omit both for zero absorption or supply absorb directly.',
    ].join('\n');
}
