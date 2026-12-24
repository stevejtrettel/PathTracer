import {scene, solid, profile, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, maple, windowRoom} from '../../../js/presets/index.js';

// Each drawing is [radius, height] with the steel tip at the origin.
const block = (r, y, h, rounding = 0) => profile.box({halfSize: [r, h], rounding}).translate([0, y]);
const bead = (r, y, t) => profile.circle({radius: t}).translate([r, y]);

// A cone from the tip out to the rim, a rounded shoulder above it, and
// a thin stem to spin it by.
const rim = [0.62, 0.86];
const top = profile.triangle({a: [0, 0.03], b: rim, c: [0, 1.2]})
    .union(bead(0.36, 0.95, 0.27), {blend: 0.12})
    .union(block(0.07, 1.6, 0.42, 0.03), {blend: 0.16})
    .union(bead(0, 2.02, 0.11), {blend: 0.03})
    .union(bead(0, 0.035, 0.035))
    .revolve();

// At this tilt the rounded steel point and the blended shoulder touch
// the same plane. The tip is a sphere centered one radius up the axis.
const tilt = 53.11744;
const lift = 0.035*(1 - Math.cos(tilt*Math.PI/180));

// Lacquer over maple. Each band of paint is a range of heights, and the
// tip is a steel pin.
const wood = maple({scale: 0.7, figure: 0.3, gloss: 0.09, roughness: 0.16});
const paint = color => gloss({diffuse: color, gloss: 0.09, roughness: 0.12});
const band = (lo, hi) => glsl`q.y > ${lo} && q.y < ${hi}`;
const steel = metal({specular: metals.chrome, roughness: 0.1});
const red = paint([0.72, 0.04, 0.03]);
const blue = paint([0.03, 0.14, 0.55]);
const yellow = paint([0.9, 0.58, 0.04]);
const green = paint([0.04, 0.38, 0.16]);
const cream = paint([0.85, 0.8, 0.68]);

const finishes = {
    left: wood
        .where(band(0.22, 0.86), yellow)
        .where(band(0.4, 0.46), green)
        .where(band(0.6, 0.66), green)
        .where(band(0.95, 1.22), green),
    right: wood
        .where(band(0.5, 1.0), red)
        .where(band(0.7, 0.76), cream)
        .where(band(1.9, 2.2), blue),
};
const toy = (name, size, turn, x, z) => solid(name, {
    shape: top,
    material: finishes[name].where(glsl`q.y < 0.075`, steel),
}).scale(size).rotateZ(tilt).rotateY(turn).translate([x, size*lift + 0.001, z]);

export default scene({
    objects: [
        toy('left', 0.95, 143, -1.78, -0.54),
        toy('right', 1.06, -37, 1.74, 0.8),
    ],
    environment: windowRoom({
        table: gloss({diffuse: [0.62, 0.6, 0.55], gloss: 0.03, roughness: 0.4}),
        power: 7,
        fill: 2.6,
        windowZ: -1.8,
    }),
});
