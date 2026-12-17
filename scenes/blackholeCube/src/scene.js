import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {opticalGrid} from '../../shared/optics/opticalGrid.js';

// A glass cube whose refractive index follows the black-hole profile
// n = (1 + M/r)². It is a real block in flat space: its faces refract by the
// index there, and inside it light bends as it would near a black hole.

// With the mass at zero the index is 1 everywhere and the cube is invisible.
const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.5,
    step: 0.005,
    value: 0.25,
});

export default scene({
    objects: [
        // Here r is the distance from the center of the cube.
        solid('cube', {
            at: [0, 0, 0],
            shape: lib.box({halfSize: [1.8, 1.8, 1.8]}),
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
            }),
        }),
    ],
    environment: opticalGrid,
});
