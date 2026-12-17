import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {opticalGrid} from '../../shared/optics/opticalGrid.js';

// Three black holes in static equilibrium. In the Majumdar–Papapetrou solution
// extremal holes can rest at any positions and their optical index sums:
// n = (1 + Σ Mᵢ/rᵢ)².

// With the mass at zero the index is 1 everywhere and the grid is undistorted.
const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.5,
    step: 0.005,
    value: 0.25,
});

export default scene({
    objects: [
        // The three holes sit at the corners of a triangle around the origin.
        solid('space', {
            at: [0, 0, 0],
            shape: lib.ball({radius: 40}),
            material: gradedIndex({
                ior: glsl`pow(1.0
                    + ${mass}/max(length(q - vec3( 0.00,  2.50, 0.0)), 1e-4)
                    + ${mass}/max(length(q - vec3(-2.17, -1.25, 0.0)), 1e-4)
                    + ${mass}/max(length(q - vec3( 2.17, -1.25, 0.0)), 1e-4), 2.0)`,
            }),
        }),
    ],
    environment: opticalGrid,
});
