import {scene, solid, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {light, gradedIndex} from '../../../js/presets/index.js';

const strength = knob('lensStrength', {
    label: 'Index gradient',
    min: 0,
    max: 1,
    value: 0.74,
});
// A luminous striped backdrop makes the bending visible.
const stripes = glsl`fract(q.x * (4.0 / 2.2)) < 0.22`;
const horizon = glsl`abs(q.y - 0.36) < 0.085`;
const chart = trace.halfSpace('chart', {
    at: [0, 0, -2.4],
    normal: [0, 0, 1],
    material: light({emit: [0.018, 0.065, 0.12]})
        .where(stripes, light({emit: [0.52, 0.83, 0.93]}))
        .where(horizon, light({emit: [1.8, 0.38, 0.055]})),
});

// Unit radius. Both indices reach 1 at the rim, matching the air.
function lens(name, x, amount) {
    const ior = glsl`sqrt(max(0.01, 1.0 + ${amount} * (1.0 - dot(q,q))))`;
    return solid(name, {
        at: [x, 0, 0],
        shape: lib.ball({radius: 1}),
        material: gradedIndex({ior}),
    });
}

export default scene({
    objects: [lens('weakLens', -1.1, 0.16), lens('variableLens', 1.1, strength)],
    environment: chart,
    sky: {type: 'solid', color: [0.075, 0.12, 0.19]},
});
