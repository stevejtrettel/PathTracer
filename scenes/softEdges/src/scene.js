import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const blend = knob('joinWidth', {
    label: 'Join width',
    min: 0.01,
    max: 0.45,
    value: 0.28,
});
const block = lib.box({halfSize: [0.61, 0.5, 0.61]});
const neck = lib.cylinder({radius: 0.26, halfHeight: 0.4, rounding: 0})
    .translate([0, 0.68, 0]);
const glaze = gloss({diffuse: [0.025, 0.32, 0.28], roughness: 0.13});

// Rounding grows the block on every side. Lift the rounded pieces by 0.09.
const rounded = block.round(0.09);

export default scene({
    objects: [
        solid('sharp', {
            at: [-1.8, 0.5, 0],
            shape: block.union(neck),
            material: glaze,
        }),
        solid('soft', {
            at: [0, 0.59, 0],
            shape: rounded.union(neck),
            material: glaze,
        }),
        solid('blended', {
            at: [1.8, 0.59, 0],
            shape: rounded.union(neck, {blend}),
            material: glaze,
        }),
    ],
    environment: studio(),
});
