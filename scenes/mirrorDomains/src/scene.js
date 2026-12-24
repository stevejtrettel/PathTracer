import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const x = knob('offsetX', {
    label: 'X offset',
    min: 0.55,
    max: 1.65,
    value: 1.12,
});
const z = knob('offsetZ', {
    label: 'Z offset',
    min: 0.55,
    max: 1.65,
    value: 0.85,
});

// Start in the positive x and z quadrant, then reflect the whole capsule.
const bar = lib.capsule({a: [-0.3, 0, -0.18], b: [0.3, 0, 0.18], radius: 0.22});

export default scene({
    objects: [
        solid('bars', {
            at: [0, 0.22, 0],
            shape: bar.translate([x, 0, z]).mirror('xz'),
            material: gloss({diffuse: [0.88, 0.33, 0.045], roughness: 0.2}),
        }),
    ],
    environment: studio({size: 1.6, color: [0.026, 0.11, 0.16]}),
});
