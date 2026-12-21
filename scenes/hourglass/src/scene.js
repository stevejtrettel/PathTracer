import {scene, solid, group, profile, lib, glsl} from '../../../js/scenegen/index.js';
import {glass, matte, metal, metals, walnut, oak, windowRoom} from '../../../js/presets/index.js';

// An hourglass half run, in a turned walnut frame with brass spindles.

// Each drawing is [radius, height], measured from the waist of the glass.
const block = (r, y, h, rounding = 0) => profile.box({halfSize: [r, h], rounding}).translate([0, y]);
const bead = (r, y, t) => profile.circle({radius: t}).translate([r, y]);

// Two bulbs that just fail to touch. Blending them pulls a narrow neck
// between the two.
const bulb = y => profile.circle({radius: 0.6}).translate([0, y]);
const outline = bulb(0.63).union(bulb(-0.63), {blend: 0.26});
const inside = outline.round(-0.032);

// Everything under a line through a point, rising at the given angle.
// Dry sand rests at about 32 degrees.
const under = ([x, y], angle) => profile.box({halfSize: [4, 2]})
    .translate([0, -2])
    .rotate(angle)
    .translate([x, y]);

// Above the neck the sand has sunk into a funnel. Below, it has piled
// into a cone, with a thin stream still falling onto the tip.
const upper = inside.intersect(under([0, 0.2], 32)).intersect(block(1, 0.38, 0.38));
const lower = inside.intersect(under([0, -0.62], -32));
const stream = lib.cylinder({radius: 0.011, halfHeight: 0.33, rounding: 0}).translate([0, -0.3, 0]);
const sand = upper.union(lower).revolve().union(stream);

const plate = y => block(0.9, y, 0.075, 0.03).union(bead(0.9, y, 0.045));
const spindle = block(0.04, 0, 1.25)
    .union(bead(0, 0, 0.085), {blend: 0.05})
    .union(bead(0, 0.62, 0.06), {blend: 0.04})
    .union(bead(0, -0.62, 0.06), {blend: 0.04})
    .revolve()
    .translate([0.76, 0, 0])
    .radial(3);

const grains = matte({
    diffuse: glsl`vec3(0.8, 0.62, 0.4)*(0.78 + 0.44*fbm(140.*q))`,
});

const timer = group('timer', [
    solid('sand', {shape: sand, material: grains}),
    solid('glass', {
        shape: outline.shell({inward: 0.028}).revolve(),
        material: glass({ior: 1.5, tint: [0.9, 0.97, 0.95], depth: 1}),
    }),
    solid('plates', {
        shape: plate(1.29).union(plate(-1.29)).revolve(),
        material: walnut({scale: 0.8, figure: 0.5, gloss: 0.08, roughness: 0.2}),
    }),
    solid('spindles', {
        shape: spindle,
        material: metal({specular: metals.brass, roughness: 0.16}),
    }),
]);

export default scene({
    objects: [timer.rotateY(20).translate([0, 1.366, 0])],
    environment: windowRoom({
        table: oak({scale: 1.4, rays: 0.15, pigment: [0.75, 0.68, 0.6], roughness: 0.42}),
        power: 7,
        fill: 2.4,
        windowZ: -2.4,
    }),
    march: {epsilon: 0.0001},
});
