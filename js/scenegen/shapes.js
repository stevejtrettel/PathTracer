//-------------------------------------------------
// SHAPES
//
// a shape comes from the library (lib.ball({radius: 1.2})) or from an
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
//     data           what a material may ask the shape (which face, which cell)
//     trace(P)       text of an exact intersection: a bare library shape only
//     uses           the files its GLSL calls
//     args           constructor inputs to scan for knobs and fields
//
// a shape with several regions has `regions` (their names) and, in place of
// dist, fill(b, p, into): one statement filling a variable for each.
//
// p is the NAME of a vec3 variable, and b is the function being written:
// b.let(type, expr) adds one line to it and returns the new variable's name.
// a method asks the shape it was called on first, and uses the answer.
//-------------------------------------------------

import {dependencies, inputs} from './declare.js';
import {bareCode, fnum, resolveGlsl, lit, F, vec, rotatePoint, scalePoint, smallestScale} from './glsl.js';
import {catalogue, readShapes} from './catalogue.js';
import {fail, take, REQUIRED} from './check.js';


//a bound for anything that lies inside s: its own bound, or s itself
const outer = (s) => s.bound ?? s.dist;

// If the new region lies in d <= reach, d - reach bounds it. Use the
// field the operation acts on. Its old bound may have a different scale.
function offset(s, reach){
    return (b, p) => `${b.let('float', s.dist(b, p))} - ${reach}`;
}

//the other shape a method is given
function shapeOf(where, x){
    if(x instanceof Shape) return x.single(where);
    fail(`${where}: needs a shape first — lib.<name>({...}) or variety(...), with or without methods applied`);
}

// Evaluate both fields at the same point, then apply a GLSL operation.
export function combine(left, right, operation, blend = 0){
    const extra = blend === 0 ? '' : `, ${F(blend)}`;
    return (b, p) => {
        const x = b.let('float', left(b, p));
        const y = right(b, p);
        return `${operation}(${x}, ${y}${extra})`;
    };
}

//the arguments of the two fbm operators, in the order their GLSL takes them
function fbmArgs(where, options){
    const o = take(where, options, {octaves: 6, erosion: 1.0, gain: 0.5, blend: 0.15, seed: 0.0});
    return [lit('int', o.octaves), F(o.erosion), F(o.gain), F(o.blend), F(o.seed)];
}


export class Shape{
    constructor({args, ...parts}){
        this[inputs] = dependencies(args);
        Object.assign(this, parts);
    }

    //a shape with several regions (glass and liquid from one call) is placed
    //by its object and takes no methods: there is no one distance to change
    single(where){
        if(!this.regions) return this;
        fail(`${where}: a shape with several regions (${this.regions.join(', ')}) cannot be changed or combined`);
    }

    //---------------------------------------------
    // move the point
    //---------------------------------------------
    // the shape is asked at a new point. so is everything else about it:
    // its bound and its data.

    #moved(where, args, inside, back = null, scale = null){
        this.single(where);
        const at = (fn) => (b, p) => {
            const q = b.let('vec3', inside(p));
            const d = fn(b, q);
            //Only a change of scale affects the distance on the way back.
            return back ? back(b.let('float', d), p) : d;
        };
        return new Shape({
            args: [this, args],
            uses:  this.uses,
            dist:  at(this.dist),
            bound: this.bound && at(this.bound),
            data:  (this.data ?? []).map(d => ({...d, call: (q, dataFor, factor = '1.0') =>
                d.call(inside(q), dataFor, scale ? `(${factor}/${scale})` : factor)})),
        });
    }

    //a grid of copies, `spacing` apart, `limit` cells out from the middle each way
    repeat(options){
        const {spacing, limit} = take('.repeat()', options, {spacing: REQUIRED, limit: REQUIRED});
        return this.#moved('.repeat()', options, p => `opRepLim(${p}, ${F(spacing)}, ${lit('vec3', limit)})`);
    }

    //reflect across coordinate planes: 'x', 'xz', 'xyz', ...
    mirror(axes){
        if(!['x', 'y', 'z', 'xy', 'xz', 'yz', 'xyz'].includes(axes)) fail(`.mirror(): needs the axes to reflect across — 'x', 'xz', 'xyz', ... — not ${JSON.stringify(axes)}`);
        return this.#moved('.mirror()', axes, p => `opSym${axes.toUpperCase()}(${p})`);
    }

    //n copies round an axis
    radial(n, options){
        const {axis} = take('.radial()', options, {axis: 'y'});
        //Only a whole number of equal wedges will meet up.
        if(n?.__knob){
            if(n.type !== 'int' || n.min < 2){
                fail(`.radial(): the number of copies is a whole number, 2 or more, so the knob '${n.name}' needs type: 'int' and a min of at least 2`);
            }
        } else if(n === undefined || typeof n === 'object'){
            fail('.radial(): needs how many copies first, e.g. .radial(7)');
        } else if(!Number.isInteger(n) || n < 2){
            fail(`.radial(): the number of copies is a whole number, 2 or more, not ${JSON.stringify(n)}`);
        }
        if(!['x', 'y', 'z'].includes(axis)) fail(`.radial(): axis is 'x', 'y' or 'z', not ${JSON.stringify(axis)}`);
        return this.#moved('.radial()', n, p => `opRadial${axis.toUpperCase()}(${p}, ${F(n)})`);
    }

    translate(at){
        const shift = vec(at, '.translate()');
        return this.#moved('.translate()', at, p => `${p} - ${shift}`);
    }

    rotate(axis, angle){
        return this.#moved('.rotate()', angle, p => rotatePoint(p, axis, angle));
    }

    scale(amount){
        const back = smallestScale(amount, '.scale()');
        return this.#moved('.scale()', amount, p => scalePoint(p, amount), d => `${d}*${back}`, Array.isArray(amount) ? null : back);
    }

    invert(){
        return this.#moved('.invert()', null, p => `opInvert(${p})`,
            (d, p) => `opInvertDistance(${p}, ${d})`);
    }


    //---------------------------------------------
    // change the distance
    //---------------------------------------------

    //write(d, p) is the new distance, given the old one in the variable d.
    //Supply a bound only when we know a cheaper way to enclose the result.
    #changed(where, args, write, bound = null){
        const s = this.single(where);
        return new Shape({
            args: [s, args],
            uses:  s.uses,
            dist:  (b, p) => write(b.let('float', s.dist(b, p)), p),
            bound,
            data:  s.data,
        });
    }

    //take the level set d = r. For a signed distance this rounds convex edges.
    round(r){
        if(r === undefined) fail(`.round(): needs how far, e.g. .round(0.1)`);
        return this.#changed('.round()', r, d => `${d} - ${F(r)}`);
    }

    //keep a skin around the surface: a thickness on both sides, or {inward, outward}
    shell(t){
        if(t === undefined) fail(`.shell(): needs a thickness, e.g. .shell(0.05), or {inward, outward}`);
        if(typeof t === 'number' || t.__knob) return this.#changed('.shell()', t, d => `abs(${d}) - ${F(t)}`);
        const {inward, outward} = take('.shell()', t, {inward: 0, outward: 0});
        const I = F(inward), O = F(outward);
        return this.#changed('.shell()', t, d => `abs(${d} - (${O} - ${I})*0.5) - (${I} + ${O})*0.5`);
    }

    //erode with an fbm of sphere lattices: {octaves, erosion, gain, blend, seed}.
    //it only removes, so the bound is unchanged
    carve(options){
        const a = fbmArgs('.carve()', options);
        return this.#changed('.carve()', options, (d, p) => `opCarveFbm(${p}, ${d}, ${a.join(', ')})`, outer(this));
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
        return this.#changed('.accrete()', options, (d, p) => `opAccreteFbm(${p}, ${d}, ${a.join(', ')})`,
                             offset(this, `(ACCRETE_REACH + 0.25*${a[3]})/(1.0 - ${a[2]})`));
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
        return this.#changed('.displace()', [field, amp], (d, p) => `(${d} + ${F(amp)}*${field.name}(${p}))/(1.0 + ${size}*(${resolveGlsl(field.gradBound)}))`,
                             offset(this, `${fnum(reach)}*${size}`));
    }

    //a change written in the scene: a glsl`` expression of d (the distance)
    //and q (the point). The author promises the result lies in d <= grow.
    //Left out, the surface stays inside.
    modify(expr, options){
        const {grow} = take('.modify()', options, {grow: null});
        if(!expr || !expr.__glsl) fail('.modify(): needs a glsl`...` expression of d and q first');
        let text = resolveGlsl(expr);
        // Keep a trailing line comment from swallowing the rest of the statement.
        if(/\/\/[^\n]*$/.test(text)) text += '\n';
        const code = bareCode(text);
        if(code.includes(';') || /(^|[^=!<>+\-*/])=(?!=)/.test(code)){
            fail('.modify(): needs one expression that gives the new distance, such as glsl`smax(d, 0.4 - length(q.xz), 0.1)`. It has a ; or an = in it, which makes it a statement.');
        }
        function expression(d, p){
            return text.replace(/\b[dq]\b/g, (word, i) => {
                if(code[i] === ' ') return word;
                return word === 'd' ? d : p;
            });
        }
        return this.#changed('.modify()', [expr, grow], expression, grow === null ? outer(this) : offset(this, F(grow)));
    }


    //---------------------------------------------
    // two shapes
    //---------------------------------------------

    // Even a blended intersection fits inside both shapes.
    intersect(other, options){
        const {blend} = take('.intersect()', options, {blend: 0});
        const a = this.single('.intersect()'), b = shapeOf('.intersect()', other);
        return new Shape({
            args: [a, b, blend],
            uses:  [...a.uses, ...b.uses],
            dist:  combine(a.dist, b.dist, blend === 0 ? 'max' : 'smax', blend),
            bound: a.bound ? combine(a.bound, outer(b), 'max') : outer(b),
            data:  a.data,
        });
    }

    // Removing material leaves the first shape's bound intact.
    subtract(other, options){
        const {blend} = take('.subtract()', options, {blend: 0});
        const a = this.single('.subtract()'), b = shapeOf('.subtract()', other);
        return new Shape({
            args: [a, b, blend],
            uses:  [...a.uses, ...b.uses],
            dist:  combine(a.dist, b.dist, blend === 0 ? 'opSubtract' : 'opSmoothSubtract', blend),
            bound: outer(a),
            data:  a.data,
        });
    }

    // A hard union fits in the union of the bounds. A blend can extend beyond both.
    union(other, options){
        const {blend} = take('.union()', options, {blend: 0});
        const a = this.single('.union()'), b = shapeOf('.union()', other);
        return new Shape({
            args: [a, b, blend],
            uses:  [...a.uses, ...b.uses],
            dist:  combine(a.dist, b.dist, blend === 0 ? 'min' : 'opSmoothUnion', blend),
            bound: blend === 0 && (a.bound || b.bound) ? combine(outer(a), outer(b), 'min') : null,
        });
    }
}


//-------------------------------------------------
// where shapes come from
//-------------------------------------------------

// One GLSL definition gives one JS function, such as ball({radius: 1.2}).
function makeShape(def){
    const {stem, params, source, regions} = def;
    const names = params.map(p => p.name);
    const uses = [...(source.needs ?? []), source];

    return function(values = {}){
        for(const key of Object.keys(values)){
            if(!names.includes(key)) fail(`scenegen: ${stem}: no parameter '${key}' (it takes: ${names.join(', ')})`);
        }
        const args = {};
        for(const {name, type} of params){
            if(values[name] === undefined) fail(`scenegen: ${stem}: missing parameter '${name}'`);
            args[name] = lit(type, values[name]);
        }

        // Each GLSL function takes its own subset of the shape's parameters.
        function call(fn, first, inputs, outputs = []){
            const list = [first, ...inputs.map(name => args[name]), ...outputs];
            return `${fn}(${list.join(', ')})`;
        }

        const bound = def.bound ? (b, p) => call(`${stem}Bound`, p, def.bound) : null;
        if(regions) return new Shape({
            args: values, uses, bound, regions,
            fill: (b, p, into) => call(`${stem}Distance`, p, names, into) + ';',
        });

        return new Shape({
            args: values, uses, bound,
            dist: (b, p) => call(`${stem}Distance`, p, names),
            data: def.dataOutputs.map(d => ({
                name: d.inject, type: d.type, call: q => call(d.fn, q, d.params),
            })),
            trace: def.trace ? P => call(`${stem}Trace`, `ray, ${P}`, def.trace) : null,
            lightRadius: stem === 'ball' ? args.radius : null,
        });
    };
}

function makeLibrary(definitions){
    const library = {};
    for(const def of definitions) library[def.stem] = makeShape(def);
    return library;
}

export const lib = makeLibrary(catalogue.values());

// A scene can keep its own shapes beside it, imported with ?raw.
export function shapes(source){
    return makeLibrary(readShapes(source));
}
