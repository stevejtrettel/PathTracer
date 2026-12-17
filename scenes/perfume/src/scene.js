import {scene, solid, profile, lib, knob} from '../../../js/scenegen/index.js';
import {glass, metal, gloss, marble, windowRoom} from '../../../js/presets/index.js';

// Rose and amber on a marble dressing table.
const cuts = knob('cuts', {
    label: 'Crystal flutes',
    type: 'int',
    min: 12,
    max: 32,
    value: 24,
});
const rose = knob('rose', {label: 'Rose tint', type: 'color', value: [0.98, 0.36, 0.52]});

const gold = metal({specular: [0.97, 0.69, 0.28], roughness: 0.19});
const cylinder = (r, y, h, rounding) => profile.box({halfSize: [r, h], rounding}).translate([0, y]);
const ring = (r, y, thickness) => profile.circle({radius: thickness}).translate([r, y]);

// Cut the ribs into the blank before hollowing the crystal. Leave a
// heavy clear foot and a smooth shoulder below the stopper.
const cutter = lib.capsule({a: [0.795, 0.245, 0], b: [0.795, 1.535, 0], radius: 0.12}).radial(cuts);
const blank = cylinder(0.72, 0.944, 0.919, 0.273)
    .union(cylinder(0.64, 0.094, 0.094, 0.041))
    .union(cylinder(0.237, 1.935, 0.135, 0.03), {blend: 0.095})
    .revolve()
    .subtract(cutter, {blend: 0.011});
const hollow = cylinder(0.608, 0.976, 0.756, 0.235);
const tall = [-0.771, 0.001, -0.255];
const short = [0.939, 0.001, 0.392];

const collar = cylinder(0.278, 2.094, 0.136, 0.018)
    .union(ring(0.274, 1.971, 0.031))
    .union(ring(0.272, 2.216, 0.026))
    .union(cylinder(0.185, 2.26, 0.06, 0.021))
    .revolve();
const stopper = lib.gem({size: 0.461})
    .scale([1, 1.13, 1])
    .intersect(lib.halfSpace({normal: [0, -1, 0]}).translate([0, -0.273, 0]))
    .round(0.006);

// The amber bottle has a flattened round belly on a small pedestal.
const bulb = profile.circle({radius: 0.824})
    .revolve()
    .scale([1, 0.81, 1])
    .translate([0, 0.72, 0]);
const well = lib.ball({radius: 0.728}).scale([1, 0.77, 1]).translate([0, 0.743, 0]);
const bands = cylinder(0.477, 0.086, 0.085, 0.034)
    .union(ring(0.466, 0.042, 0.022))
    .union(cylinder(0.315, 1.41, 0.099, 0.022))
    .union(ring(0.312, 1.354, 0.021))
    .union(ring(0.312, 1.483, 0.021))
    .union(cylinder(0.203, 1.536, 0.056, 0.012))
    .revolve();
const onyx = lib.ball({radius: 0.362}).scale([1, 0.788, 1]).translate([0, 1.827, 0]);

export default scene({
    objects: [
        solid('crystal', {
            at: tall,
            shape: blank.subtract(hollow.revolve()),
            material: glass({ior: 1.54, tint: [1, 0.84, 0.92]}),
        }),
        solid('roseWater', {
            at: tall,
            shape: hollow.round(-0.001)
                .intersect(cylinder(0.7, 0.78, 0.78, 0))
                .revolve(),
            material: glass({ior: 1.37, tint: rose}),
        }),
        solid('collar', {at: tall, shape: collar, material: gold}),
        solid('stopper', {
            at: [-0.771, 2.599, -0.255],
            shape: stopper,
            rotate: {axis: [0, 1, 0], angle: 14},
            material: glass({ior: 1.63, tint: [1, 0.72, 0.8]}),
        }),
        solid('flacon', {
            at: short,
            shape: bulb.subtract(well),
            material: glass({ior: 1.51, tint: [1, 0.86, 0.59]}),
        }),
        solid('amber', {
            at: short,
            shape: well.round(-0.001)
                .intersect(lib.halfSpace({normal: [0, 1, 0]}).translate([0, 0.977, 0])),
            material: glass({ior: 1.36, tint: [0.99, 0.42, 0.084]}),
        }),
        solid('gilt', {at: short, shape: bands, material: gold}),
        solid('onyx', {
            at: short,
            shape: onyx,
            material: gloss({diffuse: [0.009, 0.003, 0.009], gloss: 0.112, roughness: 0.137}),
        }),
    ],
    ...windowRoom({
        table: marble({scale: 2.85, pigment: [1, 0.89, 0.85], gloss: 0.085, roughness: 0.27}),
        power: 6.3,
        fill: 3.8,
        windowZ: 1.45,
    }),
    march: {epsilon: 0.00007},
});
