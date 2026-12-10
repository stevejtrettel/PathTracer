//-------------------------------------------------
// SHAPES
//
// a shape comes from the library (lib.sphere({radius: 1.2})) or from an
// equation (variety(...)), and everything done to it is a method on it, read
// left to right:
//
//     lib.box({halfSize: [0.35, 1.2, 0.35]})
//         .carve({erosion: 0.85})         carve the box,
//         .radial(7)                      then repeat it round: seven carved boxes
//
// each method returns a new shape, and the order is the order things happen.
// swap those two lines and the box is repeated first, then the whole column
// is carved.
//
// inside, a shape is a small object that writes its own GLSL:
//
//     dist(b, p)     text of the signed distance at the point p
//     bound(b, p)    text of something cheaper that never overestimates it,
//                    or null when the shape has nothing cheaper than itself
//     stop(b, p)     for a sheet: where a ray stops. left out, it is |dist|
//     data           what a material may ask the shape (which face, which cell)
//     trace(P)       text of an exact intersection: a bare library shape only
//     uses           the files its GLSL calls
//
// a shape with several regions has `regions` (their names) and, in place of
// dist, fill(b, p, into): one statement filling a variable for each.
//
// p is the NAME of a vec3 variable, and b is the function being written:
// b.let(type, expr) adds one line to it and returns the new variable's name.
// a method asks the shape it was called on first, and uses the answer.
//-------------------------------------------------

import {fnum} from './fmt.js';
import {resolveGlsl, lit, F, vec, isOrigin, localPoint, smallestScale} from './glslTag.js';
import {lib as library, shapes as readShapes, libraryFile} from './catalogue.js';
import {variety as equation, planVariety} from './varieties.js';


//a bound for anything that lies inside s: its own bound, or s itself
const outer = (s) => s.bound ?? s.dist;

//a sheet is marched to its surface from both sides
const stopOf = (s) => s.stop ?? ((b, p) => `abs(${b.let('float', s.dist(b, p))})`);

function shapeOf(x){
    if(x instanceof Shape) return x.single();
    throw new Error('scenegen: expected a shape — lib.<name>({...}) or variety(...), with or without methods applied');
}

//the arguments of the two fbm operators, in the order their GLSL takes them
const fbmArgs = ({octaves = 6, erosion = 1.0, gain = 0.5, blend = 0.15, seed = 0.0} = {}) =>
    [lit('int', octaves), F(erosion), F(gain), F(blend), F(seed)];


class Shape{
    constructor(parts){ Object.assign(this, parts); }

    //a shape with several regions (glass and liquid from one call) is placed
    //by its object and takes no methods: there is no one distance to change
    single(){
        if(!this.regions) return this;
        throw new Error(`scenegen: a shape with several regions (${this.regions.join(', ')}) cannot be modified or combined`);
    }


    //---------------------------------------------
    // move the point
    //---------------------------------------------
    // the shape is asked at a new point. so is everything else about it:
    // its bound, where a sheet stops, and its data.

    #moved(f){
        this.single();
        const at = (fn) => (b, p) => fn(b, b.let('vec3', f(p)));
        return new Shape({
            uses:  this.uses,
            dist:  at(this.dist),
            bound: this.bound && at(this.bound),
            stop:  this.stop && at(this.stop),
            data:  (this.data ?? []).map(d => ({...d, call: (q) => d.call(f(q))})),
        });
    }

    //a grid of copies, `spacing` apart, `limit` cells out from the middle each way
    repeat({spacing, limit}){ return this.#moved(p => `opRepLim(${p}, ${F(spacing)}, ${lit('vec3', limit)})`); }

    //reflect across coordinate planes: 'x', 'xz', 'xyz', ...
    mirror(axes){ return this.#moved(p => `opSym${axes.toUpperCase()}(${p})`); }

    //n copies round an axis
    radial(n, {axis = 'y'} = {}){ return this.#moved(p => `opRadial${axis.toUpperCase()}(${p}, ${F(n)})`); }

    //moved, turned and scaled inside another shape: {at, rotate: {axis, angle}, scale}.
    //the same placement an object has (glslTag.js localPoint)
    placed({at = [0, 0, 0], rotate = null, scale = null}){
        this.single();
        const move = (fn) => (b, p) => {
            const d = fn(b, b.let('vec3', localPoint(p, isOrigin(at) ? null : vec(at), {rotate, scale})));
            return scale ? `${b.let('float', d)} * ${smallestScale(scale)}` : d;
        };
        return new Shape({uses: this.uses, dist: move(this.dist), bound: this.bound && move(this.bound),
                          stop: this.stop && move(this.stop)});
    }


    //---------------------------------------------
    // change the distance
    //---------------------------------------------

    //write(b, p, d) is the new distance, given the old one in the variable d.
    //grow is how far the surface can move outward (text), or null if it
    //cannot: the bound is this shape's, pushed out by that much.
    #changed(write, grow = null){
        const s = this.single();
        return new Shape({
            uses:  s.uses,
            dist:  (b, p) => write(b, p, b.let('float', s.dist(b, p))),
            bound: grow ? (b, p) => `${b.let('float', outer(s)(b, p))} - ${grow}` : outer(s),
            data:  s.data,
        });
    }

    //move the surface outward by r, which rounds every convex edge
    round(r){ return this.#changed((b, p, d) => `${d} - ${F(r)}`, F(r)); }

    //keep a skin around the surface: a thickness on both sides, or {inward, outward}
    shell(t){
        if(typeof t === 'number' || (t && t.__knob)) return this.#changed((b, p, d) => `abs(${d}) - ${F(t)}`, F(t));
        const I = F(t.inward ?? 0), O = F(t.outward ?? 0);
        return this.#changed((b, p, d) => `abs(${d} - (${O} - ${I})*0.5) - (${I} + ${O})*0.5`, O);
    }

    //erode with an fbm of sphere lattices: {octaves, erosion, gain, blend, seed}.
    //it only removes, so the bound is unchanged
    carve(o){ return this.#changed((b, p, d) => `opCarveFbm(${p}, ${d}, ${fbmArgs(o).join(', ')})`); }

    //the same lattice grown on the surface. its reach, summed over the octaves, pushes the bound out
    accrete(o){
        const a = fbmArgs(o);
        return this.#changed((b, p, d) => `opAccreteFbm(${p}, ${d}, ${a.join(', ')})`,
                             `(ACCRETE_REACH + 0.25*${a[3]})/(1.0 - ${a[2]})`);
    }

    //add amp times a height field (fields.js). the sum is not a distance any
    //more, so it is divided by how fast it can change: 1 + amp*(the field's largest gradient)
    displace(field, amp){
        const size  = (amp && amp.__knob) ? (amp.min < 0 ? `abs(${F(amp)})` : F(amp)) : F(Math.abs(amp));
        const reach = Math.max(Math.abs(field.range[0]), Math.abs(field.range[1]));
        return this.#changed((b, p, d) => `(${d} + ${F(amp)}*${field.name}(${p}))/(1.0 + ${size}*(${resolveGlsl(field.gradBound)}))`,
                             `${fnum(reach)}*${size}`);
    }

    //a change written in the scene: a glsl`` expression of d (the distance)
    //and q (the point). grow is how far it can move the surface outward; left
    //out, the surface stays inside
    modify(expr, {grow = null} = {}){
        const text = resolveGlsl(expr);
        return this.#changed((b, p, d) => text.replace(/\bd\b/g, d).replace(/\bq\b/g, p),
                             grow === null ? null : F(grow));
    }


    //---------------------------------------------
    // two shapes
    //---------------------------------------------

    //intersect with, or cut away, another shape placed at `at`
    #cut(other, {at = [0, 0, 0], blend = 0} = {}, isClip){
        const s = this.single(), c = shapeOf(other);
        const hard = blend === 0, B = hard ? null : F(blend);
        const there  = (fn) => (b, p) => fn(b, isOrigin(at) ? p : b.let('vec3', `${p} - ${vec(at)}`));
        const cutter = there(c.dist);
        //the cutter's bound. a blend needs no allowance: smax(a, b, k) is never
        //below max(a, b), so a blended cut lies inside the sharp one
        const fits   = there(outer(c));
        const join = (d, k) => isClip ? (hard ? `max(${d}, ${k})`        : `smax(${d}, ${k}, ${B})`)
                                      : (hard ? `opSubtract(${d}, ${k})` : `opSmoothSubtract(${d}, ${k}, ${B})`);
        return new Shape({
            uses:  [...s.uses, ...c.uses],
            dist:  (b, p) => { const d = b.let('float', s.dist(b, p)); return join(d, cutter(b, p)); },
            //what is left lies inside this shape. clipped, it lies inside the
            //cutter too, so both bounds hold: take the tighter, which is the larger
            bound: !isClip ? outer(s)
                 : s.bound ? (b, p) => `max(${b.let('float', s.bound(b, p))}, ${fits(b, p)})`
                           : fits,
            //as a sheet: stop on the inner surface, and keep the cut edge sharp
            stop:  isClip ? (b, p) => `max(${stopOf(s)(b, p)}, ${cutter(b, p)})` : null,
            data:  s.data,
        });
    }

    //keep the part inside `other`
    clip(other, options){ return this.#cut(other, options, true); }

    //remove the part inside `other`
    subtract(other, options){ return this.#cut(other, options, false); }

    //both shapes as one, optionally blended. a blend bulges outward by at most a quarter of it
    union(other, {blend = 0} = {}){
        const a = this.single(), c = shapeOf(other);
        const both = (fa, fc, smooth) => (b, p) => {
            const x = b.let('float', fa(b, p)), y = b.let('float', fc(b, p));
            return smooth ? `opSmoothUnion(${x}, ${y}, ${F(blend)})` : `min(${x}, ${y})`;
        };
        const near = both(outer(a), outer(c), false);
        return new Shape({
            uses:  [...a.uses, ...c.uses],
            dist:  both(a.dist, c.dist, blend !== 0),
            //only worth having if a part has something cheaper than itself
            bound: !(a.bound || c.bound) ? null
                 : blend === 0           ? near
                                         : (b, p) => `${b.let('float', near(b, p))} - 0.25*${F(blend)}`,
        });
    }
}


//-------------------------------------------------
// where shapes come from
//-------------------------------------------------

//a shape from a file: it calls into the file's GLSL (read by catalogue.js)
function fileShape({entry: e, values}){
    const arg  = Object.fromEntries(e.params.map(p => [p.name, lit(p.type, values[p.name])]));
    const call = (fn, first, names) => `${fn}(${[first, ...names.map(n => arg[n])].join(', ')})`;
    const uses = [...(e.source.needs ?? []), e.source];
    const bound = e.bound ? (b, p) => call(`${e.stem}Bound`, p, e.bound) : null;

    //several regions: one statement fills a variable for each (emit.js names them)
    if(e.regions) return new Shape({
        uses, bound, regions: e.regions,
        fill: (b, p, into) => `${e.stem}Distance(${[p, ...e.params.map(x => arg[x.name]), ...into].join(', ')});`,
    });

    return new Shape({
        uses,
        dist:  (b, p) => call(`${e.stem}Distance`, p, e.params.map(x => x.name)),
        bound,
        data:  (e.dataOutputs ?? []).map(d => ({name: d.inject, type: d.type, call: (q) => call(d.fn, q, d.params)})),
        //only a bare library shape has these: a method returns a shape without them
        trace: e.trace ? (P) => call(`${e.stem}Trace`, `tv, ${P}`, e.trace) : null,
        lightRadius: (e.stem === 'sphere') ? arg.radius : null,
    });
}

//lib.sphere({radius: 1.2}): a shape from glsl/shapes/
export const lib = new Proxy({}, {
    get(_, name){
        const make = library[name];
        return (typeof make === 'function') ? (values) => fileShape(make(values)) : make;
    },
});

//the shapes in a GLSL file kept beside a scene (imported with ?raw), by name:
//    const {tumbler} = shapes(source);      tumbler({...}) is then a shape
export function shapes(source){
    return Object.fromEntries(Object.entries(readShapes(source)).map(
        ([name, make]) => [name, (values) => fileShape(make(values))]));
}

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
    return new Shape({uses: [libraryFile('variety')], bound: null, dist: (b, p) => planned(b).call(p)});
}
