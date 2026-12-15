import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

// The back pair share a base radius and half-height.
const radius = 0.82;
const halfHeight = 1;
const top = knob('coneTop', {
    label: 'Top radius',
    min: 0,
    max: radius,
    value: 0,
});

const enamel = diffuse => gloss({diffuse, roughness: 0.22});

export default scene({
    objects: [
        solid('cylinder', {
            at: [-1.34, halfHeight, -1.62],
            shape: lib.cylinder({radius, halfHeight, rounding: 0}),
            material: enamel([0.86, 0.39, 0.06]),
        }),
        solid('cone', {
            at: [1.34, halfHeight, -1.62],
            shape: lib.cone({halfHeight, radiusLow: radius, radiusHigh: top}),
            material: enamel([0.71, 0.07, 0.035]),
        }),
        solid('ball', {
            at: [-1.98, 0.79, 1.29],
            shape: lib.ball({radius: 0.79}),
            material: enamel([0.018, 0.26, 0.28]),
        }),
        solid('box', {
            at: [0, 0.65, 1.46],
            shape: lib.box({halfSize: [0.65, 0.65, 0.65]}).rotateY(24),
            material: enamel([0.82, 0.7, 0.52]),
        }),
        solid('torus', {
            at: [1.98, 0.86, 1.29],
            shape: lib.torus({ringRadius: 0.6, tubeRadius: 0.26}).rotateY(-26),
            material: enamel([0.035, 0.08, 0.35]),
        }),
    ],
    environment: studio({size: 1.5, color: [0.31, 0.225, 0.17]}),
});
