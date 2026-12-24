import {scene, solid, lib, knob, material} from '../../../js/scenegen/index.js';
import {metal, metals, glass, walnut, windowRoom} from '../../../js/presets/index.js';

const glaze = material({
    diffuse: [0.025, 0.24, 0.27],
    gloss: 0.09,
    roughness: 0.14,
});

const depth = knob('fluteDepth', {
    label: 'Groove depth',
    max: 0.04,
    step: 0.001,
    value: 0.022,
});

// Trim the bottom of the sphere to make a flat foot at y = -0.8.
const body = lib
    .ball({radius: 1})
    .intersect(lib.box({halfSize: [1.2, 1, 1.2]}).translate([0, 0.2, 0]));
const neck = lib
    .cylinder({radius: 0.34, halfHeight: 0.55, rounding: 0.03})
    .translate([0, 1.04, 0]);

// Join the outside, cut horizontal grooves, then hollow the vessel.
// Cutting the cavity last leaves the inside smooth.
const cavity = lib
    .ball({radius: 0.69})
    .union(lib.cylinder({radius: 0.23, halfHeight: 1, rounding: 0}).translate([0, 1, 0]));
const vase = body
    .union(neck, {blend: 0.25})
    .flute({direction: [0, 1, 0], spacing: 0.1, depth})
    .subtract(cavity, {blend: 0.018});

export default scene({
    objects: [
        solid('vase', {
            at: [-0.76, 0.8, -0.32],
            shape: vase,
            material: glaze,
        }),
        solid('ring', {
            at: [0.28, 0.105, 1.05],
            shape: lib.torus({ringRadius: 0.53, tubeRadius: 0.105}).rotateX(90),
            material: metal({specular: metals.brass, roughness: 0.13}),
        }),
        solid('marble', {
            at: [1.13, 0.68, -0.12],
            shape: lib.ball({radius: 0.68}),
            material: glass({ior: 1.5, tint: [0.95, 0.43, 0.11], depth: 1}),
        }),
    ],
    environment: windowRoom({
        table: walnut({scale: 1.75, roughness: 0.24}),
        windowZ: 1.8,
    }),
});
