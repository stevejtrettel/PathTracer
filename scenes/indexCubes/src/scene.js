import {scene, solid, lib, trace, knob, glsl, material} from '../../../js/scenegen/index.js';
import {glass, gradedIndex, isolines} from '../../../js/presets/index.js';

const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.18,
    step: 0.005,
    value: 0.09,
});

const uniform = glass({ior: 1.5});
// Clamp the distance to avoid division by zero at the center of the cube.
const radius = glsl`max(length(q), 1e-4)`;
const graded = gradedIndex({ior: glsl`pow(1.0 + ${mass} / ${radius}, 2.0)`});
const cube = lib.box({halfSize: [1, 1, 1]}).round(0.045);

// Evenly spaced stripes behind both cubes.
const blue = material({diffuse: [0, 0, 0], emit: [0.008, 0.025, 0.055]});
const stripes = isolines(glsl`q.y / 0.39`, {width: 0.065});
const white = material({diffuse: [0, 0, 0], emit: [0.43, 0.76, 0.93]});
const gold = material({diffuse: [0, 0, 0], emit: [1.8, 0.45, 0.045]});
const screen = trace.halfSpace('screen', {
    at: [0, 0, -1.65],
    normal: [0, 0, 1],
    material: blue.where(stripes, white).where(glsl`abs(q.y) < 0.032`, gold),
});

export default scene({
    objects: [
        solid('left', {
            at: [-1.2, 0, 0],
            shape: cube,
            material: uniform,
        }),
        solid('right', {
            at: [1.2, 0, 0],
            shape: cube,
            material: graded,
        }),
    ],
    environment: screen,
    sky: {type: 'gradient', top: [0.6, 0.8, 1], bottom: [0.01, 0.02, 0.05]},
});
