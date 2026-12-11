//-------------------------------------------------
// SHAPES
//
// a shape comes from the library (lib.sphere({radius: 1.2})) or from an
// equation (variety(...), in variety.js), and everything done to it is a method on it, read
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
// a shape also carries two facts, for catching mistakes (check.js):
//     exact      its distance is a true distance. false once displaced, and
//                then it cannot be rounded, shelled, carved or modified
//     endless    it goes on forever (a variety not yet clipped), so the object
//                it is given to must have a bound
//
// p is the NAME of a vec3 variable, and b is the function being written:
// b.let(type, expr) adds one line to it and returns the new variable's name.
// a method asks the shape it was called on first, and uses the answer.
//-------------------------------------------------

import {fnum, resolveGlsl, lit, F, vec, isOrigin, localPoint, smallestScale} from './glsl.js';
import {catalogue, shapeBuilder, shapes as readShapes} from './catalogue.js';
import {fail, take, REQUIRED} from './check.js';


//a bound for anything that lies inside s: its own bound, or s itself
const outer = (s) => s.bound ?? s.dist;

//a sheet is marched to its surface from both sides, unless its shape says where to stop
export const stopOf = (s) => s.stop ?? ((b, p) => `abs(${b.let('float', s.dist(b, p))})`);

//the other shape a method is given
function shapeOf(where, x){
    if(x instanceof Shape) return x.single(where);
    fail(`${where}: needs a shape first — lib.<name>({...}) or variety(...), with or without methods applied`);
}

//the arguments of the two fbm operators, in the order their GLSL takes them
function fbmArgs(where, options){
    const o = take(where, options, {octaves: 6, erosion: 1.0, gain: 0.5, blend: 0.15, seed: 0.0});
    return [lit('int', o.octaves), F(o.erosion), F(o.gain), F(o.blend), F(o.seed)];
}


export class Shape{
    constructor(parts){ Object.assign(this, {exact: true, endless: false}, parts); }

    //a shape with several regions (glass and liquid from one call) is placed
    //by its object and takes no methods: there is no one distance to change
    single(where){
        if(!this.regions) return this;
        fail(`${where}: a shape with several regions (${this.regions.join(', ')}) cannot be changed or combined`);
    }

    //a displaced shape's distance is only an underestimate, so nothing that
    //needs a true distance may follow
    #needsExact(where){
        if(!this.exact) fail(`${where} after .displace(): a displaced shape's distance is no longer exact. Do this first, then displace.`);
    }


    //---------------------------------------------
    // move the point
    //---------------------------------------------
    // the shape is asked at a new point. so is everything else about it:
    // its bound, where a sheet stops, and its data.

    #moved(where, f){
        this.single(where);
        const at = (fn) => (b, p) => fn(b, b.let('vec3', f(p)));
        return new Shape({
            exact: this.exact, endless: this.endless,
            uses:  this.uses,
            dist:  at(this.dist),
            bound: this.bound && at(this.bound),
            stop:  this.stop && at(this.stop),
            data:  (this.data ?? []).map(d => ({...d, call: (q) => d.call(f(q))})),
        });
    }

    //a grid of copies, `spacing` apart, `limit` cells out from the middle each way
    repeat(options){
        const {spacing, limit} = take('.repeat()', options, {spacing: REQUIRED, limit: REQUIRED});
        return this.#moved('.repeat()', p => `opRepLim(${p}, ${F(spacing)}, ${lit('vec3', limit)})`);
    }

    //reflect across coordinate planes: 'x', 'xz', 'xyz', ...
    mirror(axes){
        if(!['x', 'y', 'z', 'xy', 'xz', 'yz', 'xyz'].includes(axes)) fail(`.mirror(): needs the axes to reflect across — 'x', 'xz', 'xyz', ... — not ${JSON.stringify(axes)}`);
        return this.#moved('.mirror()', p => `opSym${axes.toUpperCase()}(${p})`);
    }

    //n copies round an axis
    radial(n, options){
        const {axis} = take('.radial()', options, {axis: 'y'});
        if(n === undefined || typeof n === 'object' && !n.__knob) fail(`.radial(): needs how many copies first, e.g. .radial(7)`);
        //the fold cuts the circle into n equal wedges, and they only meet up for a whole number
        if(n.__knob ? (n.type !== 'int' || n.min < 2) : !(Number.isInteger(n) && n >= 2)){
            fail(`.radial(): the number of copies is a whole number, 2 or more` + (n.__knob ? `, so the knob '${n.name}' needs type: 'int' and a min of at least 2` : `, not ${JSON.stringify(n)}`));
        }
        if(!['x', 'y', 'z'].includes(axis)) fail(`.radial(): axis is 'x', 'y' or 'z', not ${JSON.stringify(axis)}`);
        return this.#moved('.radial()', p => `opRadial${axis.toUpperCase()}(${p}, ${F(n)})`);
    }

    //moved, turned and scaled inside another shape: {at, rotate: {axis, angle}, scale}.
    //the same placement an object has (glsl.js localPoint)
    placed(options){
        const {at, rotate, scale} = take('.placed()', options, {at: [0, 0, 0], rotate: null, scale: null});
        this.single('.placed()');
        const inside = (p) => localPoint(p, isOrigin(at) ? null : vec(at), {rotate, scale});
        const move = (fn) => (b, p) => {
            const d = fn(b, b.let('vec3', inside(p)));
            return scale ? `${b.let('float', d)}*${smallestScale(scale)}` : d;
        };
        return new Shape({exact: this.exact, endless: this.endless, uses: this.uses,
                          dist: move(this.dist), bound: this.bound && move(this.bound), stop: this.stop && move(this.stop),
                          data: (this.data ?? []).map(d => ({...d, call: (q) => d.call(inside(q))}))});
    }


    //---------------------------------------------
    // change the distance
    //---------------------------------------------

    //write(b, p, d) is the new distance, given the old one in the variable d.
    //grow is how far the surface can move outward (text), or null if it
    //cannot: the bound is this shape's, pushed out by that much.
    #changed(where, write, grow = null, exact = this.exact){
        const s = this.single(where);
        return new Shape({
            exact, endless: s.endless,
            uses:  s.uses,
            dist:  (b, p) => write(b, p, b.let('float', s.dist(b, p))),
            bound: grow ? (b, p) => `${b.let('float', outer(s)(b, p))} - ${grow}` : outer(s),
            data:  s.data,
        });
    }

    //move the surface outward by r, which rounds every convex edge
    round(r){
        if(r === undefined) fail(`.round(): needs how far, e.g. .round(0.1)`);
        this.#needsExact('.round()');
        return this.#changed('.round()', (b, p, d) => `${d} - ${F(r)}`, F(r));
    }

    //keep a skin around the surface: a thickness on both sides, or {inward, outward}
    shell(t){
        if(t === undefined) fail(`.shell(): needs a thickness, e.g. .shell(0.05), or {inward, outward}`);
        this.#needsExact('.shell()');
        if(typeof t === 'number' || t.__knob) return this.#changed('.shell()', (b, p, d) => `abs(${d}) - ${F(t)}`, F(t));
        const {inward, outward} = take('.shell()', t, {inward: 0, outward: 0});
        const I = F(inward), O = F(outward);
        return this.#changed('.shell()', (b, p, d) => `abs(${d} - (${O} - ${I})*0.5) - (${I} + ${O})*0.5`, O);
    }

    //erode with an fbm of sphere lattices: {octaves, erosion, gain, blend, seed}.
    //it only removes, so the bound is unchanged
    carve(options){
        const a = fbmArgs('.carve()', options);
        this.#needsExact('.carve()');
        return this.#changed('.carve()', (b, p, d) => `opCarveFbm(${p}, ${d}, ${a.join(', ')})`);
    }

    //the same lattice grown on the surface. its reach, summed over the octaves,
    //pushes the bound out: each octave reaches `gain` times as far as the one
    //before, so the sum is finite only while gain stays below 1
    accrete(options){
        const a = fbmArgs('.accrete()', options);
        const gain = options?.gain ?? 0.5;
        if(gain.__knob ? (gain.min < 0 || gain.max >= 1) : !(gain >= 0 && gain < 1)){
            fail(`.accrete(): gain must stay at or above 0 and below 1` + (gain.__knob ? `, so the knob '${gain.name}' needs its min and max inside that` : `, not ${JSON.stringify(gain)}`)
               + `. At 1 the growth, and the bound, have no end.`);
        }
        this.#needsExact('.accrete()');
        return this.#changed('.accrete()', (b, p, d) => `opAccreteFbm(${p}, ${d}, ${a.join(', ')})`,
                             `(ACCRETE_REACH + 0.25*${a[3]})/(1.0 - ${a[2]})`);
    }

    //add amp times a height field (declare.js). the sum is not a distance any
    //more, so it is divided by how fast it can change: 1 + amp*(the field's largest gradient)
    displace(field, amp){
        if(!field || !field.__field || amp === undefined) fail(`.displace(): needs a field and how much, e.g. .displace(bumps, 0.2)`);
        if(!field.gradBound || !field.range){
            fail(`.displace(): the field '${field.name}' does not say how steep and how tall it is. `
               + `Give it {gradBound, range} (js/presets/fields.js has ready-made ones).`);
        }
        const size  = (amp && amp.__knob) ? (amp.min < 0 ? `abs(${F(amp)})` : F(amp)) : F(Math.abs(amp));
        const reach = Math.max(Math.abs(field.range[0]), Math.abs(field.range[1]));
        return this.#changed('.displace()', (b, p, d) => `(${d} + ${F(amp)}*${field.name}(${p}))/(1.0 + ${size}*(${resolveGlsl(field.gradBound)}))`,
                             `${fnum(reach)}*${size}`, false);
    }

    //a change written in the scene: a glsl`` expression of d (the distance)
    //and q (the point). grow is how far it can move the surface outward; left
    //out, the surface stays inside
    modify(expr, options){
        const {grow} = take('.modify()', options, {grow: null});
        if(!expr || !expr.__glsl) fail('.modify(): needs a glsl`...` expression of d and q first');
        this.#needsExact('.modify()');
        const text = resolveGlsl(expr);
        //it is written into the middle of a line, so it must be one expression
        if(text.includes(';') || /(^|[^=!<>+\-*/])=(?!=)/.test(text)){
            fail('.modify(): needs one expression that gives the new distance, such as glsl`smax(d, 0.4 - length(q.xz), 0.1)`. It has a ; or an = in it, which makes it a statement.');
        }
        return this.#changed('.modify()', (b, p, d) => text.replace(/\bd\b/g, d).replace(/\bq\b/g, p),
                             grow === null ? null : F(grow));
    }


    //---------------------------------------------
    // two shapes
    //---------------------------------------------

    //intersect with, or cut away, another shape placed at `at`
    #cut(where, other, options, isClip){
        const {at, blend} = take(where, options, {at: [0, 0, 0], blend: 0});
        const s = this.single(where), c = shapeOf(where, other);
        const hard = blend === 0, B = hard ? null : F(blend);
        const there  = (fn) => (b, p) => fn(b, isOrigin(at) ? p : b.let('vec3', `${p} - ${vec(at)}`));
        const cutter = there(c.dist);
        //the cutter's bound. a blend needs no allowance: smax(a, b, k) is never
        //below max(a, b), so a blended cut lies inside the sharp one
        const fits   = there(outer(c));
        const join = (d, k) => isClip ? (hard ? `max(${d}, ${k})`        : `smax(${d}, ${k}, ${B})`)
                                      : (hard ? `opSubtract(${d}, ${k})` : `opSmoothSubtract(${d}, ${k}, ${B})`);
        return new Shape({
            exact: s.exact && c.exact,
            //what is clipped to fit inside the cutter ends where the cutter ends
            endless: isClip ? c.endless : s.endless,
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
    clip(other, options){ return this.#cut('.clip()', other, options, true); }

    //remove the part inside `other`
    subtract(other, options){ return this.#cut('.subtract()', other, options, false); }

    //both shapes as one, optionally blended. a blend bulges outward by at most a quarter of it
    union(other, options){
        const {blend} = take('.union()', options, {blend: 0});
        const a = this.single('.union()'), c = shapeOf('.union()', other);
        const both = (fa, fc, smooth) => (b, p) => {
            const x = b.let('float', fa(b, p)), y = b.let('float', fc(b, p));
            return smooth ? `opSmoothUnion(${x}, ${y}, ${F(blend)})` : `min(${x}, ${y})`;
        };
        const near = both(outer(a), outer(c), false);
        return new Shape({
            exact: a.exact && c.exact, endless: a.endless || c.endless,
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
        trace: e.trace ? (P) => call(`${e.stem}Trace`, `ray, ${P}`, e.trace) : null,
        lightRadius: (e.stem === 'sphere') ? arg.radius : null,
    });
}

//lib.sphere({radius: 1.2}): a shape from glsl/shapes/
export const lib = new Proxy({}, {
    get(_, name){
        if(typeof name !== 'string' || name === 'then' || name.startsWith('__')) return undefined;
        const shape = catalogue.get(name);
        if(!shape) throw new Error(`scenegen: no shape '${name}' in glsl/shapes/ (there are: ${[...catalogue.keys()].sort().join(', ')})`);
        const build = shapeBuilder(shape);
        return (values) => fileShape(build(values));
    },
});

//the shapes in a GLSL file kept beside a scene (imported with ?raw), by name:
//    const {tumbler} = shapes(source);      tumbler({...}) is then a shape
export function shapes(source){
    return Object.fromEntries(Object.entries(readShapes(source)).map(
        ([name, make]) => [name, (values) => fileShape(make(values))]));
}
