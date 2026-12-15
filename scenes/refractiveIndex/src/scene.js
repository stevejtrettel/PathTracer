import {scene, solid, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {light, glass} from '../../../js/presets/index.js';

const index = knob('lensIndex', {
    label: 'Center index',
    min: 1,
    max: 1.8,
    value: 1.33,
});
// A luminous striped backdrop makes the bending visible.
const stripes = glsl`fract(q.x * (4.0 / 2.17)) < 0.22`;
const horizon = glsl`abs(q.y - 0.36) < 0.085`;
const chart = trace.halfSpace('chart', {
    at: [0, 0, -2.4],
    normal: [0, 0, 1],
    material: light({emit: [0.018, 0.065, 0.12]})
        .where(stripes, light({emit: [0.52, 0.83, 0.93]}))
        .where(horizon, light({emit: [1.8, 0.38, 0.055]})),
});

function lens(name, x, ior) {
    return solid(name, {
        at: [x, 0, 0],
        shape: lib.ball({radius: 1}),
        material: glass({ior}),
    });
}

export default scene({
    objects: [
        lens('leftLens', -2.17, 1.08),
        lens('centerLens', 0, index),
        lens('rightLens', 2.17, 1.8),
    ],
    environment: chart,
    sky: {type: 'solid', color: [0.075, 0.12, 0.19]},
});
