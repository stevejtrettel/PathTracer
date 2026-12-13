// A profile writes its distance at a vec2. Each lift supplies that
// point from a vec3 and gives back an ordinary Shape.
import {Shape, combine} from './shapes.js';
import {F, lit, factor} from './glsl.js';
import {fail, take, REQUIRED} from './check.js';

function point(v){
    if(Array.isArray(v) && v.length === 2) return `vec2(${v.map(F).join(', ')})`;
    return lit('vec2', v);
}

function primitive(options, name, ...args){
    return new Profile((b, p) => `sd${name}2D(${p}, ${args.join(', ')})`, options);
}

export const profile = {
    circle(options){
        const {radius} = take('profile.circle()', options, {radius: REQUIRED});
        return primitive(options, 'Circle', F(radius));
    },
    box(options){
        const {halfSize, rounding} = take('profile.box()', options, {halfSize: REQUIRED, rounding: 0});
        return primitive(options, 'Box', point(halfSize), F(rounding));
    },
    segment(options){
        const {a, b} = take('profile.segment()', options, {a: REQUIRED, b: REQUIRED});
        return primitive(options, 'Segment', point(a), point(b));
    },
    arc(options){
        const {radius, halfAngle} = take('profile.arc()', options, {radius: REQUIRED, halfAngle: REQUIRED});
        if(halfAngle?.__knob ? halfAngle.min < 0 || halfAngle.max > 180 : halfAngle < 0 || halfAngle > 180){
            fail('profile.arc(): halfAngle must be between 0 and 180 degrees');
        }
        return primitive(options, 'Arc', F(radius), `radians(${F(halfAngle)})`);
    },
    triangle(options){
        const {a, b, c} = take('profile.triangle()', options, {a: REQUIRED, b: REQUIRED, c: REQUIRED});
        return primitive(options, 'Triangle', point(a), point(b), point(c));
    },
    polygon(options){
        const {sides, radius} = take('profile.polygon()', options, {sides: REQUIRED, radius: REQUIRED});
        if(sides?.__knob ? sides.type !== 'int' || sides.min < 3 : !Number.isInteger(sides) || sides < 3){
            fail('profile.polygon(): sides must be a whole number of at least 3');
        }
        return primitive(options, 'Polygon', lit('int', sides), F(radius));
    },
};

export class Profile{
    constructor(dist, args){ this.dist = dist; this.args = args; }

    translate(at){
        const shift = point(at);
        return new Profile((b, p) => this.dist(b, b.let('vec2', `${p} - ${shift}`)), [this, at]);
    }

    rotate(degrees){
        // rot2 acts clockwise on a column vector, undoing the profile's turn.
        const angle = F(degrees);
        return new Profile((b, p) => this.dist(b, b.let('vec2', `rot2(radians(${angle}))*${p}`)), [this, degrees]);
    }

    round(radius){
        const r = factor(F(radius));
        return new Profile((b, p) => `${this.dist(b, p)} - ${r}`, [this, radius]);
    }

    shell(thickness){
        const t = factor(F(thickness));
        return new Profile((b, p) => `abs(${this.dist(b, p)}) - ${t}`, [this, thickness]);
    }

    #combine(other, options, method, sharp, smooth){
        if(!(other instanceof Profile)) fail(`.${method}(): expected another 2D profile`);
        const {blend} = take(`.${method}()`, options, {blend: 0});
        return new Profile(combine(this.dist, other.dist, blend === 0 ? sharp : smooth, blend), [this, other, blend]);
    }

    union(other, options){
        return this.#combine(other, options, 'union', 'min', 'opSmoothUnion');
    }

    intersect(other, options){
        return this.#combine(other, options, 'intersect', 'max', 'opSmoothIntersect');
    }

    subtract(other, options){
        return this.#combine(other, options, 'subtract', 'opSubtract', 'opSmoothSubtract');
    }

    // x is radial distance from the y axis, y is height.
    revolve(radius = 0){
        const r = F(radius);
        return new Shape({args: [this, radius], uses: [], dist: (b, p) => {
            const q = b.let('vec2', `opRevolution(${p}, ${r})`);
            return this.dist(b, q);
        }});
    }

    // A partial revolution with two flat ends. Angle is the entire arc.
    bend(options){
        const {radius, angle} = take('.bend()', options, {radius: REQUIRED, angle: REQUIRED});
        const lo = angle?.__knob ? angle.min : angle;
        const hi = angle?.__knob ? angle.max : angle;
        if(lo <= 0 || hi > 360) fail('.bend(): angle must be positive and at most 360 degrees');
        const ring = this.revolve(radius);
        const a = F(angle);
        return new Shape({args: [this, options], uses: [], dist: (b, p) =>
            `opBend(${ring.dist(b, p)}, ${p}, radians(${a}))`});
    }

    // As for extrude, the original drawing lies in the middle (z = 0).
    twist(options){
        const {halfDepth, angle} = take('.twist()', options, {halfDepth: REQUIRED, angle: REQUIRED});
        if((halfDepth?.__knob ? halfDepth.min : halfDepth) <= 0){
            fail('.twist(): halfDepth must be positive');
        }
        const h = F(halfDepth), a = F(angle);
        return new Shape({args: [this, options], uses: [], dist: (b, p) => {
            const k = b.let('float', `radians(${a})/(2.0*${factor(h)})`);
            const q = b.let('vec2', `rot2(${k}*${p}.z)*${p}.xy`);
            const d = this.dist(b, q);
            return `opTwistedExtrusion(${d}, ${p}, ${k}, ${h})`;
        }});
    }

    extrude(halfDepth, options){
        const {rounding} = take('.extrude()', options, {rounding: 0});
        const h = F(halfDepth), r = F(rounding);
        return new Shape({args: [this, halfDepth, options], uses: [], dist: (b, p) => {
            const d = this.dist(b, b.let('vec2', `${p}.xy`));
            return `opExtrusion(${d}, ${p}.z, ${h}, ${r})`;
        }});
    }
}
