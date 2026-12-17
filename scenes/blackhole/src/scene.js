import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {opticalGrid} from '../../shared/optics/opticalGrid.js';

// A single Majumdar–Papapetrou black hole, as a sphere of graded index
// n = (1 + M/r)² that contains the camera. Rays that fall in make the shadow.
// The rest bend on their way to the grid on the walls, giving an Einstein ring.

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
        // Radius 40 keeps the wall within the marcher's range and its index
        // within about 1% of vacuum. The max() keeps r away from zero at the hole.
        solid('space', {
            at: [0, 0, 0],
            shape: lib.ball({radius: 40}),
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
            }),
        }),
    ],
    environment: opticalGrid,
});
