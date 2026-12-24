import {scene, solid, lib, knob, material} from '../../../js/scenegen/index.js';
import {studio} from '../../../js/presets/index.js';

const depth = knob('fluteDepth', {
    label: 'Groove depth',
    max: 0.04,
    step: 0.001,
    value: 0.022,
});

const glaze = material({
    diffuse: [0.025, 0.24, 0.27],
    gloss: 0.09,
    roughness: 0.14,
});
const coral = glaze.with({diffuse: [0.68, 0.087, 0.04]});

// Trim the bottom of the sphere to make a flat foot at y = -0.8.
const body = lib.ball({radius: 1})
    .intersect(lib.box({halfSize: [1.2, 1, 1.2]}).translate([0, 0.2, 0]));
const neck = lib.cylinder({radius: 0.34, halfHeight: 0.55, rounding: 0.03})
    .translate([0, 1.04, 0]);

const cavity = lib.ball({radius: 0.69})
    .union(lib.cylinder({radius: 0.23, halfHeight: 1, rounding: 0}).translate([0, 1, 0]));

// Cut the cavity after fluting so the inside stays smooth.
const vase = body
    .union(neck, {blend: 0.25})
    .flute({direction: [0, 1, 0], spacing: 0.1, depth})
    .subtract(cavity, {blend: 0.018});

export default scene({
    objects: [
        solid('blue', {
            at: [-1.1, 0.8, 0],
            shape: vase,
            material: glaze,
        }),
        solid('red', {
            at: [1.1, 0.8, 0],
            shape: vase,
            material: coral,
        }),
    ],
    environment: studio(),
});
