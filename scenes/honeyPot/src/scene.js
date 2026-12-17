import {scene, solid, profile, lib, knob} from '../../../js/scenegen/index.js';
import {glass, maple, oak, gloss, stoneware, windowRoom} from '../../../js/presets/index.js';

// Wildflower honey and a turned maple dipper on a breakfast table.

const tint = knob('honeyTint', {label: 'Honey tint', type: 'color', value: [0.995, 0.68, 0.11]});
const level = knob('level', {
    label: 'Honey level',
    min: 0.38,
    max: 1.75,
    value: 1.347,
});
const honey = glass({ior: 1.485, tint, depth: 0.85});
const disk = (r, y, h, rounding) => profile.box({halfSize: [r, h], rounding}).translate([0, y]);
const bead = (r, y, t) => profile.circle({radius: t}).translate([r, y]);
const jarAt = [-1.02, 0.001, -0.32];

// The rounded body swells below a rolled rim. Two pairs of beads are
// pressed into the glass, leaving a wide, clear band between them.
const blank = disk(0.931, 0.885, 0.852, 0.463)
    .union(disk(0.698, 0.081, 0.081, 0.041))
    .union(disk(0.724, 1.777, 0.185, 0.032), {blend: 0.115})
    .union(bead(0.719, 1.953, 0.058))
    .union(bead(0.726, 1.843, 0.028))
    .union(bead(0.924, 0.481, 0.027))
    .union(bead(0.93, 0.552, 0.026))
    .union(bead(0.93, 1.199, 0.026))
    .union(bead(0.924, 1.269, 0.027));
const inside = disk(0.859, 0.907, 0.767, 0.407)
    .union(disk(0.659, 1.803, 0.387, 0.04), {blend: 0.138});
const jar = blank.subtract(inside, {blend: 0.029}).revolve();
const syrup = inside.round(-0.001)
    .revolve()
    .intersect(lib.halfSpace({normal: [0, 1, 0]}).translate([0, level, 0]));

const plateAt = [0.618, 0.001, 0.784];
const plate = disk(0.705, 0.068, 0.032, 0.03)
    .union(profile.segment({a: [0.69, 0.068], b: [1.015, 0.155]}).round(0.032), {blend: 0.035})
    .union(bead(0.533, 0.035, 0.035))
    .revolve();
const rim = bead(1.02, 0.155, 0.032).revolve();

// Turn six fins on a single dowel. The two central fins bear on the
// dish and the spherical knob at the other end rests on the oak.
let turn = disk(0.087, 0.934, 1.331, 0.069)
    .union(bead(0, -0.318, 0.141))
    .union(bead(0, 2.274, 0.142), {blend: 0.066});
for (const [i, r] of [0.246, 0.308, 0.342, 0.342, 0.308, 0.246].entries()) {
    turn = turn.union(disk(r, (i - 2.5)*0.143, 0.044, 0.032), {blend: 0.028});
}
const dipper = turn.revolve().rotate([0, 0, 1], -90);
const drop = 0.342 + 0.101 - 0.143;
const tilt = Math.atan2(drop, 2.274 - 0.0715);
const head = [0.376, 0.143 + 2.274*Math.sin(tilt), 0.852];

const pool = (x, z, r, h) => lib.ball({radius: r}).scale([1, h/r, 0.84]).translate([x, 0.103, z]);
const drops = pool(0.084, 0.297, 0.238, 0.075)
    .union(pool(0.201, 0.231, 0.177, 0.071), {blend: 0.06})
    .union(pool(0.406, 0.364, 0.069, 0.032))
    .intersect(lib.halfSpace({normal: [0, -1, 0]}).translate([0, 0.101, 0]));

export default scene({
    objects: [
        solid('jar', {
            at: jarAt,
            shape: jar,
            material: glass({ior: 1.51, roughness: 0.008, tint: [0.88, 0.974, 0.936]}),
        }),
        solid('honey', {
            at: jarAt,
            shape: syrup,
            material: honey,
        }),
        solid('saucer', {
            at: plateAt,
            shape: plate,
            material: stoneware({
                scale: 0.55,
                iron: 0.24,
                pigment: [1.06, 1.145, 1.237],
                gloss: 0.058,
                roughness: 0.235,
            }),
        }),
        solid('line', {
            at: plateAt,
            shape: rim,
            material: gloss({diffuse: [0.014, 0.091, 0.126], roughness: 0.14}),
        }),
        solid('drops', {
            at: plateAt,
            shape: drops,
            material: honey,
        }),
        solid('dipper', {
            at: head,
            shape: dipper.rotate([0, 0, 1], -tilt*180/Math.PI),
            rotate: {axis: [0, 1, 0], angle: 32},
            material: maple({scale: 0.96, pigment: [0.95, 0.77, 0.56]}),
        }),
    ],
    ...windowRoom({
        table: oak({scale: 1.04, rays: 0.35, roughness: 0.46, pigment: [0.77, 0.68, 0.61]}),
        power: 6.75,
        fill: 1.85,
        windowZ: -2.65,
    }),
    march: {epsilon: 0.00008},
});
