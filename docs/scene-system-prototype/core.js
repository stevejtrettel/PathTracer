//-------------------------------------------------
// THE SCENE COMPILER
//
// a scene.js builds a list of objects. each object has a SHAPE, and a shape is
// two functions that write GLSL:
//
//     dist(body, p)     the signed distance at the point p
//     bound(body, p)    something cheaper that never overestimates it (or null)
//
// p is the NAME of a vec3 variable. `body` is the function being written:
// body.let(type, expr) adds one line and returns the new variable's name.
//
// a modifier takes a shape and returns a shape. that is the whole mechanism:
// nothing is recorded and folded later, the nesting in scene.js IS the code.
//-------------------------------------------------

import {fnum, fvec2, fvec3, fvec4, indent, pad, commentLines} from './fmt.js';
import {isGlsl, resolveGlsl, bodyText, valueText} from './glslTag.js';
import {isMat, isChoice, choiceLeaves, matKind, matIsMedium, SURF_TYPES, MEDIUM_TYPES} from './materials.js';
import {drainKnobs} from './knobs.js';
import {drainFields} from './fields.js';
import {planVariety} from './varieties.js';


//-------------------------------------------------
// values -> GLSL text
//-------------------------------------------------

const KNOB_TYPE = {float: 'float', int: 'int', bool: 'bool', color: 'vec3', vec2: 'vec2'};

//a value filling a slot of GLSL type `type`: a knob is its uniform's name,
//a glsl`` fragment is its text, a number or array is a literal
function lit(type, v){
    if(v && v.__knob){
        const kt = KNOB_TYPE[v.type];
        if(kt === type) return v.name;
        if(type === 'float' && kt === 'int') return `float(${v.name})`;
        throw new Error(`the ${v.type} knob '${v.name}' cannot fill a ${type} slot`);
    }
    if(v && typeof v === 'object' && !Array.isArray(v)) return valueText(v);   //a glsl`` fragment, or a named value
    if(type === 'int')  return String(v);
    if(type === 'vec2') return fvec2(v);
    if(type === 'vec3') return fvec3(v);
    if(type === 'vec4') return fvec4(v);
    return fnum(v);
}
const F = (v) => lit('float', v);

//a position: all numbers -> a vec3 literal; otherwise each part on its own
function vec(at){
    if(isGlsl(at)) return `(${resolveGlsl(at)})`;
    if(at.every(x => typeof x === 'number')) return fvec3(at);
    return `vec3(${at.map(F).join(', ')})`;
}
const isZero = (at) => Array.isArray(at) && at.every(x => x === 0);


//-------------------------------------------------
// a function body being written
//-------------------------------------------------

class Body{
    constructor(owner){ this.lines = []; this.count = {}; this.owner = owner; }
    let(type, expr, hint = (type === 'vec3' ? 'q' : 'd')){
        const n = (this.count[hint] = (this.count[hint] ?? 0) + 1);
        const name = n === 1 ? hint : hint + n;
        this.lines.push(`    ${type} ${name} = ${expr};`);
        return name;
    }
    text(ret){ return [...this.lines, `    return ${ret};`].join('\n'); }
}


//-------------------------------------------------
// shapes
//-------------------------------------------------

//a bound for something that lies inside s: s's own bound, or s itself
const outer = (s) => s.bound ?? s.dist;

//a sheet is marched to its surface from either side: |d|, unless the shape says otherwise
const stopOf = (s) => s.stop ?? ((b, p) => `abs(${b.let('float', s.dist(b, p))})`);

//anything a scene passes as a shape -> {dist, bound, ...}
function asShape(x){
    if(x && x.dist) return x;
    if(x && x.__variety) return varietyShape(x.__variety);
    if(x && x.entry) return libShape(x);
    throw new Error('expected a shape: lib.<name>({...}), variety(...), or a modified one');
}

//a library shape: calls into glsl/shapes/<stem>.glsl (catalogue.js)
function libShape({entry: e, values}){
    const arg  = Object.fromEntries(e.params.map(p => [p.name, lit(p.type, values[p.name])]));
    const args = (names) => names.map(n => arg[n]);
    const call = (fn, first, names) => `${fn}(${[first, ...args(names)].join(', ')})`;
    return {
        uses:  [e],
        dist:  (b, p) => call(`${e.stem}Distance`, p, e.params.map(x => x.name)),
        bound: e.bound ? (b, p) => call(`${e.stem}Bound`, p, e.bound) : null,
        //only a bare library shape has these: any modifier returns a new shape without them
        trace: e.trace ? (P) => `${e.stem}Trace(tv, ${[P, ...args(e.trace)].join(', ')})` : null,
        lightRadius: (e.stem === 'sphere') ? arg.radius : null,
        data:  (e.dataOutputs ?? []).map(d => ({name: d.inject, type: d.type, call: (q) => call(d.fn, q, d.params)})),
        outputs: e.outputs,
    };
}

//an equation's zero set (varieties.js writes the gradient code, per object)
function varietyShape(v){
    return {
        uses: [], bound: null, variety: true,
        dist: (b, p) => b.owner.variety(v).call(p),
    };
}

//--- modifiers that move the point --------------------------------------

function fold(s0, f){
    const s = asShape(s0);
    const at = (fn) => (b, p) => fn(b, b.let('vec3', f(p)));
    //the shape's data (which face, which cell) is read at the moved point too
    const data = (s.data ?? []).map(d => ({...d, call: (q) => d.call(f(q))}));
    return {uses: s.uses, dist: at(s.dist), bound: s.bound && at(s.bound), stop: s.stop && at(s.stop), data};
}

export const repLim = (s, {spacing, limit}) => fold(s, p => `opRepLim(${p}, ${F(spacing)}, ${lit('vec3', limit)})`);
export const mirror = (s, {axes})           => fold(s, p => `opSym${axes.toUpperCase()}(${p})`);
export const radial = (s, {n, axis = 'y'})  => fold(s, p => `opRadial${axis.toUpperCase()}(${p}, ${F(n)})`);

//--- modifiers that change the distance ---------------------------------

//f(b, p, d) is the new distance, given the old one in the variable d.
//grow is how far the surface can move outward (text), or null if it cannot.
function field(s0, f, grow = null, extra = {}){
    const s = asShape(s0);
    return {
        uses:  [...s.uses, ...(extra.uses ?? [])],
        dist:  (b, p) => f(b, p, b.let('float', s.dist(b, p))),
        bound: grow ? (b, p) => `${b.let('float', outer(s)(b, p))} - ${grow}` : outer(s),
        data:  s.data,
        ...extra,
    };
}

export const round = (s, {r}) => field(s, (b, p, d) => `${d} - ${F(r)}`, F(r));

export function shell(s, {thickness, inward = 0, outward = 0}){
    if(thickness !== undefined) return field(s, (b, p, d) => `abs(${d}) - ${F(thickness)}`, F(thickness));
    const I = F(inward), O = F(outward);
    return field(s, (b, p, d) => `abs(${d} - (${O} - ${I})*0.5) - (${I} + ${O})*0.5`, O);
}

const fbmArgs = ({octaves = 6, erosion = 1.0, gain = 0.5, blend = 0.15, seed = 0.0}) =>
    [lit('int', octaves), F(erosion), F(gain), F(blend), F(seed)];

export const carve = (s, o = {}) =>
    field(s, (b, p, d) => `opCarveFbm(${p}, ${d}, ${fbmArgs(o).join(', ')})`);

export function accrete(s, o = {}){
    const a = fbmArgs(o);
    return field(s, (b, p, d) => `opAccreteFbm(${p}, ${d}, ${a.join(', ')})`,
                 `(ACCRETE_REACH + 0.25*${a[3]})/(1.0 - ${a[2]})`);
}

//add a height field. the sum is not a distance any more, so it is divided
//by how fast it can change: 1 + amp*(the field's largest gradient)
export function displace(s, {by, amp}){
    const size = (amp && amp.__knob) ? (amp.min < 0 ? `abs(${F(amp)})` : F(amp)) : F(Math.abs(amp));
    const reach = Math.max(Math.abs(by.range[0]), Math.abs(by.range[1]));
    return field(s, (b, p, d) => `(${d} + ${F(amp)}*${by.name}(${p}))/(1.0 + ${size}*(${resolveGlsl(by.gradBound)}))`,
                 `${fnum(reach)}*${size}`);
}

//intersect with / cut away another shape, placed at `at`
function cut(s0, c0, at, blend, isClip){
    const s = asShape(s0), c = asShape(c0);
    const hard = blend === 0, B = hard ? null : F(blend);
    const there = (fn) => (b, p) => fn(b, isZero(at) ? p : b.let('vec3', `${p} - ${vec(at)}`));
    const cutter = there(c.dist);
    const join = (d, k) => isClip ? (hard ? `max(${d}, ${k})`        : `smax(${d}, ${k}, ${B})`)
                                  : (hard ? `opSubtract(${d}, ${k})` : `opSmoothSubtract(${d}, ${k}, ${B})`);
    return {
        uses:  [...s.uses, ...c.uses],
        dist:  (b, p) => { const d = b.let('float', s.dist(b, p)); return join(d, cutter(b, p)); },
        //what is cut to fit inside the cutter is bounded by the cutter
        bound: isClip ? (hard ? there(outer(c)) : (b, p) => `${b.let('float', there(outer(c))(b, p))} - ${B}`)
                      : outer(s),
        data:  s.data,
        //as a sheet: stop on the inner surface, with the cut kept sharp
        stop:  isClip ? (b, p) => `max(${stopOf(s)(b, p)}, ${cutter(b, p)})` : null,
    };
}
export const clip     = (s, {to,   at = [0, 0, 0], blend = 0}) => cut(s, to,   at, blend, true);
export const subtract = (s, {what, at = [0, 0, 0], blend = 0}) => cut(s, what, at, blend, false);

//--- putting shapes together ---------------------------------------------

//two shapes as one, optionally blended. the blend bulges outward by at most blend/4
export function union(a0, c0, {blend = 0} = {}){
    const a = asShape(a0), c = asShape(c0);
    const both = (fa, fc, grow) => (b, p) => {
        const x = b.let('float', fa(b, p)), y = b.let('float', fc(b, p));
        return grow ? `opSmoothUnion(${x}, ${y}, ${F(blend)})` : `min(${x}, ${y})`;
    };
    return {
        uses:  [...a.uses, ...c.uses],
        dist:  both(a.dist, c.dist, blend !== 0),
        //only worth having if a part has something cheaper than itself
        bound: !(a.bound || c.bound) ? null
             : blend === 0 ? both(outer(a), outer(c), false)
             : (b, p) => `${b.let('float', both(outer(a), outer(c), false)(b, p))} - 0.25*${F(blend)}`,
    };
}

//a shape moved, turned and scaled inside its parent
export function placed(s0, {at = [0, 0, 0], rotate = null, scale = null}){
    const s = asShape(s0);
    const move = (fn) => (b, p) => {
        let q = `${p} - ${vec(at)}`;
        if(rotate) q = `(${q}) * rot3AxisAngle(normalize(${fvec3(rotate.axis)}), ${F(rotate.angle)})`;
        if(scale)  q = `(${q}) / ${fvec3(scale)}`;
        const d = fn(b, b.let('vec3', q));
        return scale ? `${b.let('float', d)} * ${fnum(Math.min(...scale))}` : d;
    };
    return {uses: s.uses, dist: move(s.dist), bound: s.bound && move(s.bound), stop: s.stop && move(s.stop)};
}

//a modifier written in the scene: an expression of d and q
export function modifier(s, {expr, bound}){
    const text = resolveGlsl(expr);
    return field(s, (b, p, d) => text.replace(/\bd\b/g, d).replace(/\bq\b/g, p),
                 bound === 'keep' ? null : F(bound.inflate));
}


//-------------------------------------------------
// the scene's entries
//-------------------------------------------------

export const object = (name, spec) => ({__node: 'object', name, ...spec});
export const sheet  = (name, spec) => ({__node: 'sheet',  name, ...spec});
export const group  = (name, spec) => ({__node: 'group',  name, ...spec});
export const scene  = (spec) => ({__scene: true, knobs: drainKnobs(), fields: drainFields(), ...spec});


//-------------------------------------------------
// one entry -> its GLSL
//-------------------------------------------------

//where an entry sits: its position text, and the text of its local point
function placement(node, defs){
    const NAME = node.name.toUpperCase();
    let P = vec(node.at);
    if(Array.isArray(node.at) && node.at.every(x => typeof x === 'number')){
        defs.push(`const vec3 ${NAME}_P = ${P};`);
        P = `${NAME}_P`;
    }
    if(!node.rotate && !node.scale) return {P, local: `p - ${P}`, back: null, placed: false};

    let moved = `p - ${P}`, rot = '';
    if(node.rotate){
        rot   = `    mat3 rot = rot3AxisAngle(normalize(${fvec3(node.rotate.axis)}), ${F(node.rotate.angle)});\n`;
        moved = `(${moved}) * rot`;
    }
    if(node.scale) moved = `(${moved}) / ${fvec3(node.scale)}`;
    defs.push(`vec3 toLocal_${node.name}(vec3 p){\n${rot}    return ${moved};\n}`);
    //a local distance is a world one once multiplied by the smallest scale
    return {P, local: `toLocal_${node.name}(p)`, back: node.scale ? fnum(Math.min(...node.scale)) : null, placed: true};
}
const scaled = (expr, back) => back ? `(${expr}) * ${back}` : expr;


function compileObject(node, cx){
    const {name} = node, isSheet = node.__node === 'sheet';
    const defs = [], uses = [...(node.uses ?? []).map(u => u.entry)];
    const {P, local, back, placed} = placement(node, defs);

    //a variety writes its gradient code once per object
    const owner = {variety: (v) => (owner.planned ??= (() => {
        const plan = planVariety(v, name, {value: (type, suffix, val) => lit(type, val)}, cx.seenFns);
        uses.push(...plan.usesEntries);
        cx.shared.push(...plan.shared);
        return plan;
    })())};

    const s = asShape(node.shape);
    const fn = (fnName, write) => {
        const b = new Body(owner);
        const ret = write(b, b.let('vec3', local));
        return `float ${fnName}(vec3 p){\n${b.text(scaled(ret, back))}\n}`;
    };

    const sdf = fn(`sdf_${name}`, s.dist);
    if(owner.planned) defs.push(owner.planned.defs);
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '') + sdf);

    const analytic = !!s.trace && !placed && !cx.media.has(name);
    const marched  = !analytic && isSheet;
    if(marched) defs.push(fn(`march_${name}`, stopOf(s)));

    //the bound: written in the scene, or the shape's own (in the object's frame)
    let bound = null;
    if(!analytic){
        if(node.bound){
            const e = bodyText(node.bound);
            bound = `float bound_${name}(vec3 p){\n    vec3 q = p - ${P};\n    return ${e};\n}`;
        }
        else if(s.bound && (!placed || cx.boundPlaced)) bound = fn(`bound_${name}`, s.bound);
    }
    if(bound)    defs.push(bound);
    if(analytic) defs.push(`float trace_${name}(Vector tv){\n    return ${s.trace(P)};\n}`);

    const region = {
        name, NAME: name.toUpperCase(), local, sheet: isSheet,
        material: node.material, front: node.front, back: node.back,
        nestedIn: node.nestedIn ?? null,
        data: (s.data ?? []).map(d => ({name: d.name, type: d.type, call: d.call('q')})),
    };
    const march = marched ? `march_${name}(p)` : `sdf_${name}(p)`;
    return {
        name, defs, uses: [...uses, ...s.uses], regions: [region],
        sdfAll: `    gSDF[ID_${region.NAME}] = ${march};`,
        march:  analytic ? null : {bound: !!bound, call: march},
        trace:  analytic ? `trace_${name}(tv)` : null,
        light:  (analytic && s.lightRadius && isMat(node.material) && node.material.surf.emit !== undefined)
                    ? `c = ${P}; r = ${s.lightRadius};` : null,
    };
}

//one evaluation, written in the scene, giving several regions
function compileGroup(node){
    const {name} = node, names = Object.keys(node.regions), list = names.join(', ');
    const defs = [];
    const {P, local, back} = placement(node, defs);
    if(node.consts) defs.push(bodyText(node.consts));

    const toWorld = back ? '\n' + names.map(r => `    ${r} *= ${back};`).join('\n') : '';
    defs.push((node.comment ? commentLines(node.comment) + '\n' : '')
        + `void sdf_${name}(vec3 p, ${names.map(r => `out float ${r}`).join(', ')}){\n`
        + `    vec3 q = ${local};\n${indent(bodyText(node.sdf), 4)}${toWorld}\n}`);
    //each region alone, for its normal
    defs.push(names.map(r => `float sdf_${r}(vec3 p){ float ${list}; sdf_${name}(p, ${list}); return ${r}; }`).join('\n'));
    if(node.bound) defs.push(`float bound_${name}(vec3 p){\n    vec3 q = p - ${P};\n    return ${bodyText(node.bound)};\n}`);

    return {
        name, defs, uses: (node.uses ?? []).map(u => u.entry),
        regions: names.map(r => ({name: r, NAME: r.toUpperCase(), local, sheet: false, data: [],
                                  material: node.regions[r].material, nestedIn: node.regions[r].nestedIn ?? null})),
        sdfAll: `    sdf_${name}(p, ${names.map(r => `gSDF[ID_${r.toUpperCase()}]`).join(', ')});`,
        march:  {bound: !!node.bound, group: names},
        trace: null, light: null,
    };
}


//-------------------------------------------------
// materials
//-------------------------------------------------

//`m.surf.x = value;` for each field a bundle sets
function assign(lhs, types, fields){
    return Object.keys(types).filter(k => fields[k] !== undefined)
        .map(k => `    ${lhs}.${k} = ${lit(types[k], fields[k])};`);
}

function bundleBody(m){
    return [`    Material m = defaultMaterial();${m.name ? `      //${m.name}` : ''}`,
            ...assign('m.surf', SURF_TYPES, m.surf),
            ...assign('m.interior', MEDIUM_TYPES, m.interior),
            '    return m;'].join('\n');
}

//a bundle, a choose() between bundles, or a body written in the scene
function materialBody(x){
    if(isMat(x)) return bundleBody(x);
    if(isChoice(x)){
        return [...x.cases.map(c => `    if(${resolveGlsl(c.cond)}){\n${indent(materialBody(c.mat), 4)}\n    }`),
                materialBody(x.otherwise)].join('\n');
    }
    return indent(bodyText(x), 4);
}

//q and the shape's data (faceData, ...) for a body that names them
function locals(text, r){
    const data = r.data.filter(d => new RegExp(`\\b${d.name}\\b`).test(text));
    return ((/\bq\b/.test(text) || data.length) ? `    vec3 q = ${r.local};\n` : '')
         + data.map(d => `    ${d.type} ${d.name} = ${d.call};\n`).join('');
}

function materialFn(r){
    if(r.sheet){
        const f = materialBody(r.front), k = materialBody(r.back);
        return `Material material_${r.name}(vec3 p, inout Vector n, bool front){\n`
             + `    if(front){\n${indent(locals(f, r) + f, 4)}\n    }\n${locals(k, r)}${k}\n}`;
    }
    const body = materialBody(r.material);
    return `Material material_${r.name}(vec3 p, inout Vector n){\n${locals(body, r)}${body}\n}`;
}

//might light scatter inside this region? a bundle says; a written body might
const leaves   = (r) => r.sheet ? [] : (isMat(r.material) || isChoice(r.material)) ? choiceLeaves(r.material) : null;
const scatters = (r) => { const l = leaves(r); return l === null || l.some(m => matKind(m) === 'subsurface'); };


//-------------------------------------------------
// the whole scene
//-------------------------------------------------

const banner = (t) => `//--- ${t} ${'-'.repeat(Math.max(3, 66 - t.length))}`;

//`if(id == ID_A){ return f(a); } ... return f(last);`
const byId = (regions, f, last = null) => {
    const rows = regions.map(r => `    if(id == ID_${r.NAME}){ return ${f(r)}; }`);
    if(last === null) rows[rows.length - 1] = `    return ${f(regions[regions.length - 1])};`;
    else rows.push(`    return ${last};`);
    return rows.join('\n');
};

//the knobs, each with its saved value (settings.js) or the one it was declared with
function knobValues(knobs, saved = {}){
    return knobs.map(({__knob, ...k}) => {
        const v = saved[k.name];
        return (v === undefined) ? {...k} : {...k, value: Array.isArray(v) ? [...v] : v};
    });
}

export function emit(description, settings = {}, options = {}){
    const {objects, knobs = [], fields = [], ambient = null} = description;

    //a region whose index of refraction varies with position bends light
    //inside it, and its surface must be marched
    const media = new Set();
    for(const node of objects){
        if(matIsMedium(node.material)) media.add(node.name);
        for(const [r, spec] of Object.entries(node.regions ?? {})) if(matIsMedium(spec.material)) media.add(r);
    }

    const cx = {media, shared: [], seenFns: new Map(), boundPlaced: !!(options.boundPlaced ?? description.boundPlaced)};
    const units   = objects.map(node => node.__node === 'group' ? compileGroup(node) : compileObject(node, cx));
    const regions = units.flatMap(u => u.regions);
    const walk    = regions.some(scatters);

    //a curved medium's index is one function, read by the ray marcher and by its own material
    const curved = regions.filter(r => media.has(r.name));
    for(const r of curved){
        r.index    = resolveGlsl(r.material.interior.ior);
        r.material = {...r.material, interior: {...r.material.interior,
                      ior: {__expr: true, text: `indexField_${r.name}(${r.local})`}}};
    }

    const out = [];

    //library files the scene names (the always-compiled ones are already in the shader)
    const seen = new Set();
    for(const e of units.flatMap(u => u.uses)){
        if(e.vocabulary || seen.has(e.stem)) continue;
        seen.add(e.stem);
        out.push(`//--- library: ${e.file} ---\n` + e.src.trimEnd());
    }
    for(const block of description.glsl ?? []) out.push(bodyText(block));

    out.push(`//--- the objects, inner to outer\n`
        + regions.map((r, i) => `const int ID_${r.NAME} = ${i};`).join('\n')
        + `\n\nconst int N_OBJ = ${regions.length};\nfloat gSDF[N_OBJ];`);

    if(fields.length) out.push(fields.map(f => f.body).join('\n\n'));
    if(curved.length) out.push(curved.map(r => `float indexField_${r.name}(vec3 q){\n    return ${r.index};\n}`).join('\n\n'));
    const shared = new Map(cx.shared.map(s => [s.key, s.text]));
    if(shared.size) out.push([...shared.values()].join('\n\n'));

    for(const u of units){
        out.push([banner(u.name), ...u.defs, ...u.regions.map(materialFn)].join('\n\n'));
    }

    //--- the lists ---------------------------------------------------------
    const sheets = regions.filter(r => r.sheet).map(r => `id == ID_${r.NAME}`);
    const lists = [
        `void sdfAll(vec3 p){\n${units.map(u => u.sdfAll).join('\n')}\n}`,
        `float sdfOf(int id, vec3 p){\n${byId(regions, r => `sdf_${r.name}(p)`)}\n}`,
        `bool isSheet(int id){ return ${sheets.length ? sheets.join(' || ') : 'false'}; }`,
        `Material materialOf(int id, vec3 p, inout Vector n, bool front){\n`
            + `${byId(regions, r => `material_${r.name}(p, n${r.sheet ? ', front' : ''})`)}\n}`,
    ];
    if(walk){
        //inside a region means inside its surface and outside everything nested in it
        const inside = (r) => r.sheet ? 'false' : [`sdf_${r.name}(p) < 0.0`,
            ...regions.filter(x => x.nestedIn === r.name).map(x => `sdf_${x.name}(p) >= 0.0`)].join(' && ');
        lists.push(`bool insideOf(int id, vec3 p){\n${byId(regions, inside, 'false')}\n}`);
    }
    if(curved.length){
        lists.push(`bool isMedium(int id){ return ${curved.map(r => `id == ID_${r.NAME}`).join(' || ')}; }`);
        lists.push(`float indexFieldOf(int id, vec3 p){\n${byId(curved, r => `indexField_${r.name}(${r.local})`, '1.0')}\n}`);
    }
    if(ambient){
        lists.push(`Medium ambientMedium(){\n    Medium m = defaultMedium();\n${assign('m', MEDIUM_TYPES, ambient).join('\n')}\n    return m;\n}`);
    }
    out.push([banner('the lists'), ...lists].join('\n\n'));

    //--- what the ray marches, and what it intersects exactly -----------------
    const steps = units.filter(u => u.march).map(u => {
        const b = `b_${u.name}`;
        if(u.march.group){
            const g = u.march.group, list = g.join(', ');
            const all = `float ${list};\n        sdf_${u.name}(p, ${list});\n        d = min(d, ${g.reduce((a, x) => `min(${a}, ${x})`)});`;
            return u.march.bound
                ? `    float ${b} = bound_${u.name}(p);\n    if(${b} > BOUND_MARGIN){ d = min(d, ${b}); }\n    else{\n        ${all}\n    }`
                : `    {\n        ${all}\n    }`;
        }
        //a region nested inside this one would be hidden by it: march the shell between them
        const call = regions.filter(x => x.nestedIn === u.name)
            .reduce((acc, x) => `max(${acc}, -sdf_${x.name}(p))`, u.march.call);
        return u.march.bound
            ? `    float ${b} = bound_${u.name}(p);\n    d = min(d, (${b} > BOUND_MARGIN) ? ${b} : ${call});`
            : `    d = min(d, ${call});`;
    });
    const traces = units.filter(u => u.trace).map(u => `    d = min(d, ${u.trace});`);
    const lights = units.filter(u => u.light).map(u => u.light);
    out.push([banner('the scene'),
        `float sdf_Scene(Vector tv){\n    vec3 p = tv.pos;\n    float d = maxDist;\n${steps.join('\n')}\n    return d;\n}`,
        `float trace_Scene(Vector tv){\n    float d = maxDist;\n${traces.join('\n')}\n    return d;\n}`,
        `int numLights(){ return ${lights.length}; }`,
        `void lightSphere(int i, out vec3 c, out float r){\n`
            + (lights.length ? lights.map((l, i) => i < lights.length - 1 ? `    if(i == ${i}){ ${l} return; }` : `    ${l}`).join('\n')
                             : '    c = vec3(0.); r = 0.;') + `\n}`,
    ].join('\n\n'));

    const defines = [...(settings.defines ?? []),
        ...(walk ? ['SCENE_SUBSURFACE'] : []),
        ...(curved.length ? ['SCENE_HAS_MEDIA'] : []),
        ...(ambient ? ['SCENE_AMBIENT_MEDIUM'] : [])];
    const result = {...settings, params: knobValues(knobs, settings.values), authored: settings};
    if(defines.length) result.defines = [...new Set(defines)];
    if(description.sky   !== undefined) result.sky   = description.sky;
    if(description.march !== undefined) result.march = description.march;

    return {scene: out.join('\n\n\n') + '\n', settings: result};
}
