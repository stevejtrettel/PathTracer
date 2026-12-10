//-------------------------------------------------
// SHAPES
//
// a shape is a small object that writes its own GLSL:
//
//     dist(b, p)     text of the signed distance at the point p
//     bound(b, p)    text of something cheaper that never overestimates it,
//                    or null when the shape has nothing cheaper than itself
//     stop(b, p)     for a sheet: where a ray stops. left out, it is |dist|
//     data           what a material may ask the shape (which face, which cell)
//     trace(P)       text of an exact intersection: a bare library shape only
//     uses           the library files its GLSL calls
//
// p is the NAME of a vec3 variable, and b is the function being written:
// b.let(type, expr) adds one line to it and returns the new variable's name.
//
// a modifier takes a shape and returns a shape. the one inside is asked
// first and its answer used, so the nesting written in a scene IS the code:
// radial(carve(box)) carves one box and repeats it; carve(radial(box))
// repeats the box and carves the whole column.
//-------------------------------------------------

import {fnum, fvec3} from './fmt.js';
import {resolveGlsl, lit, F, vec, isOrigin} from './glslTag.js';
import {lib as files, catalogue} from './catalogue.js';
import {variety as equation, planVariety} from './varieties.js';


//a bound for anything that lies inside s: its own bound, or s itself
const outer = (s) => s.bound ?? s.dist;

//a sheet is marched to its surface from both sides
const stopOf = (s) => s.stop ?? ((b, p) => `abs(${b.let('float', s.dist(b, p))})`);

function shapeOf(x){
    if(x && x.dist) return x;
    throw new Error('scenegen: expected a shape — lib.<name>({...}), variety(...), or one of those modified');
}


//-------------------------------------------------
// where shapes come from
//-------------------------------------------------

//a library shape: calls into its file in glsl/shapes/ (read by catalogue.js)
function libShape({entry: e, values}){
    const arg  = Object.fromEntries(e.params.map(p => [p.name, lit(p.type, values[p.name])]));
    const call = (fn, first, names) => `${fn}(${[first, ...names.map(n => arg[n])].join(', ')})`;
    return {
        uses:  [e],
        dist:  (b, p) => call(`${e.stem}Distance`, p, e.params.map(x => x.name)),
        bound: e.bound ? (b, p) => call(`${e.stem}Bound`, p, e.bound) : null,
        data:  (e.dataOutputs ?? []).map(d => ({name: d.inject, type: d.type, call: (q) => call(d.fn, q, d.params)})),
        //only a bare library shape has these: a modifier returns a shape without them
        trace: e.trace ? (P) => call(`${e.stem}Trace`, `tv, ${P}`, e.trace) : null,
        lightRadius: (e.stem === 'sphere') ? arg.radius : null,
    };
}

//lib.sphere({radius: 1.2}) is a shape. the name alone (lib.bottle) stands
//for the file, for a node whose own GLSL calls into it (uses: [lib.bottle])
export const lib = new Proxy({}, {
    get(_, name){
        const file = files[name];
        if(typeof file !== 'function') return file;
        const make = (values) => libShape(file(values));
        make.entry = file.entry;
        return make;
    },
});

//an equation's zero set. its gradient code is written once for each object
//that uses it, in front of that object's sdf (varieties.js)
export function variety(source, options){
    const v = equation(source, options).__variety;
    const planned = (b) => b.owner.once(v, () => {
        const scene = b.owner.scene;
        const plan = planVariety(v, b.owner.name, {value: (type, suffix, val) => lit(type, val)},
                                 (scene.varietyFunctions ??= new Map()));
        b.owner.define(plan.defs);
        b.owner.share(plan.shared);
        return plan;
    });
    return {uses: [catalogue.get('variety')], bound: null, dist: (b, p) => planned(b).call(p)};
}


//-------------------------------------------------
// modifiers that move the point
//-------------------------------------------------
// the shape inside is asked at a new point. so is everything else about it:
// its bound, where a sheet stops, and its data.

function moved(s0, f){
    const s = shapeOf(s0);
    const at = (fn) => (b, p) => fn(b, b.let('vec3', f(p)));
    return {
        uses:  s.uses,
        dist:  at(s.dist),
        bound: s.bound && at(s.bound),
        stop:  s.stop && at(s.stop),
        data:  (s.data ?? []).map(d => ({...d, call: (q) => d.call(f(q))})),
    };
}

export const repLim = (s, {spacing, limit}) => moved(s, p => `opRepLim(${p}, ${F(spacing)}, ${lit('vec3', limit)})`);
export const mirror = (s, {axes})           => moved(s, p => `opSym${axes.toUpperCase()}(${p})`);
export const radial = (s, {n, axis = 'y'})  => moved(s, p => `opRadial${axis.toUpperCase()}(${p}, ${F(n)})`);

//a shape moved, turned and scaled inside another
export function placed(s0, {at = [0, 0, 0], rotate = null, scale = null}){
    const s = shapeOf(s0);
    const move = (fn) => (b, p) => {
        let q = `${p} - ${vec(at)}`;
        if(rotate) q = `(${q}) * rot3AxisAngle(normalize(${fvec3(rotate.axis)}), ${F(rotate.angle)})`;
        if(scale)  q = `(${q}) / ${fvec3(scale)}`;
        const d = fn(b, b.let('vec3', q));
        //a distance measured in the scaled frame is a true one once multiplied by the smallest scale
        return scale ? `${b.let('float', d)} * ${fnum(Math.min(...scale))}` : d;
    };
    return {uses: s.uses, dist: move(s.dist), bound: s.bound && move(s.bound), stop: s.stop && move(s.stop)};
}


//-------------------------------------------------
// modifiers that change the distance
//-------------------------------------------------

//write(b, p, d) is the new distance, given the old one in the variable d.
//grow is how far the surface can move outward (text), or null if it cannot:
//the bound is the inner shape's, pushed out by that much.
function changed(s0, write, grow = null){
    const s = shapeOf(s0);
    return {
        uses:  s.uses,
        dist:  (b, p) => write(b, p, b.let('float', s.dist(b, p))),
        bound: grow ? (b, p) => `${b.let('float', outer(s)(b, p))} - ${grow}` : outer(s),
        data:  s.data,
    };
}

export const round = (s, {r}) => changed(s, (b, p, d) => `${d} - ${F(r)}`, F(r));

//keep a skin around the surface: {thickness} on both sides, or {inward, outward}
export function shell(s, {thickness, inward = 0, outward = 0}){
    if(thickness !== undefined) return changed(s, (b, p, d) => `abs(${d}) - ${F(thickness)}`, F(thickness));
    const I = F(inward), O = F(outward);
    return changed(s, (b, p, d) => `abs(${d} - (${O} - ${I})*0.5) - (${I} + ${O})*0.5`, O);
}

const fbmArgs = ({octaves = 6, erosion = 1.0, gain = 0.5, blend = 0.15, seed = 0.0}) =>
    [lit('int', octaves), F(erosion), F(gain), F(blend), F(seed)];

//erode with an fbm of sphere lattices. it only removes, so the bound is unchanged
export const carve = (s, o = {}) =>
    changed(s, (b, p, d) => `opCarveFbm(${p}, ${d}, ${fbmArgs(o).join(', ')})`);

//the same lattice grown on the surface. its reach, summed over the octaves, pushes the bound out
export function accrete(s, o = {}){
    const a = fbmArgs(o);
    return changed(s, (b, p, d) => `opAccreteFbm(${p}, ${d}, ${a.join(', ')})`,
                   `(ACCRETE_REACH + 0.25*${a[3]})/(1.0 - ${a[2]})`);
}

//add a height field. the sum is not a distance any more, so it is divided
//by how fast it can change: 1 + amp*(the field's largest gradient)
export function displace(s, {by, amp}){
    const size  = (amp && amp.__knob) ? (amp.min < 0 ? `abs(${F(amp)})` : F(amp)) : F(Math.abs(amp));
    const reach = Math.max(Math.abs(by.range[0]), Math.abs(by.range[1]));
    return changed(s, (b, p, d) => `(${d} + ${F(amp)}*${by.name}(${p}))/(1.0 + ${size}*(${resolveGlsl(by.gradBound)}))`,
                   `${fnum(reach)}*${size}`);
}

//a modifier written in the scene: an expression of d (the distance) and q
//(the point). bound: 'keep' if the surface stays inside, {inflate: v} if it
//can move outward by at most v
export function modifier(s, {expr, bound}){
    const text = resolveGlsl(expr);
    return changed(s, (b, p, d) => text.replace(/\bd\b/g, d).replace(/\bq\b/g, p),
                   bound === 'keep' ? null : F(bound.inflate));
}


//-------------------------------------------------
// two shapes
//-------------------------------------------------

//intersect with, or cut away, another shape placed at `at`
function cut(s0, c0, at, blend, isClip){
    const s = shapeOf(s0), c = shapeOf(c0);
    const hard = blend === 0, B = hard ? null : F(blend);
    const there  = (fn) => (b, p) => fn(b, isOrigin(at) ? p : b.let('vec3', `${p} - ${vec(at)}`));
    const cutter = there(c.dist);
    const join = (d, k) => isClip ? (hard ? `max(${d}, ${k})`        : `smax(${d}, ${k}, ${B})`)
                                  : (hard ? `opSubtract(${d}, ${k})` : `opSmoothSubtract(${d}, ${k}, ${B})`);
    return {
        uses:  [...s.uses, ...c.uses],
        dist:  (b, p) => { const d = b.let('float', s.dist(b, p)); return join(d, cutter(b, p)); },
        //what is cut to fit inside the cutter is bounded by the cutter (a blend bulges past it)
        bound: !isClip ? outer(s)
             : hard    ? there(outer(c))
                       : (b, p) => `${b.let('float', there(outer(c))(b, p))} - ${B}`,
        //as a sheet: stop on the inner surface, and keep the cut edge sharp
        stop:  isClip ? (b, p) => `max(${stopOf(s)(b, p)}, ${cutter(b, p)})` : null,
        data:  s.data,
    };
}
export const clip     = (s, {to,   at = [0, 0, 0], blend = 0}) => cut(s, to,   at, blend, true);
export const subtract = (s, {what, at = [0, 0, 0], blend = 0}) => cut(s, what, at, blend, false);

//two shapes as one, optionally blended. a blend bulges outward by at most a quarter of it
export function union(a0, c0, {blend = 0} = {}){
    const a = shapeOf(a0), c = shapeOf(c0);
    const both = (fa, fc, smooth) => (b, p) => {
        const x = b.let('float', fa(b, p)), y = b.let('float', fc(b, p));
        return smooth ? `opSmoothUnion(${x}, ${y}, ${F(blend)})` : `min(${x}, ${y})`;
    };
    const near = both(outer(a), outer(c), false);
    return {
        uses:  [...a.uses, ...c.uses],
        dist:  both(a.dist, c.dist, blend !== 0),
        //only worth having if a part has something cheaper than itself
        bound: !(a.bound || c.bound) ? null
             : blend === 0           ? near
                                     : (b, p) => `${b.let('float', near(b, p))} - 0.25*${F(blend)}`,
    };
}
