import {scene, solid, knob, trace, glsl} from '../../../js/scenegen/index.js';
import {kleinianStandardBox, gloss, quadLight} from '../../../js/presets/index.js';

const kleinR = knob('kleinR', {
    label: 'Klein R',
    min: 1.4,
    max: 2.2,
    step: 0.001,
    value: 1.8,
});
const kleinI = knob('kleinI', {
    label: 'Klein I',
    min: 0,
    max: 2,
    step: 0.001,
    value: 1.8,
});
const detail = knob('detail', {
    label: 'Iterations',
    type: 'int',
    min: 10,
    max: 40,
    value: 32,
});

const porcelain = gloss({diffuse: [0.86, 0.81, 0.71], gloss: 0.095, roughness: 0.155});

export default scene({
    objects: [
        solid('klein', {
            shape: kleinianStandardBox({kleinR, kleinI, iterations: detail, offset: [0.9, 0.8, 0]}),
            material: porcelain,
        }),
    ],
    environment: trace.quad('paper', {
        at: [0, 0, -9], u: [36, 0, 0], v: [0, 36, 0],
        material: gloss({
            diffuse: [0, 0, 0], gloss: 0,
            emit: glsl`vec3(0.003, 0.004, 0.006)
                + vec3(0.036, 0.043, 0.054)*exp(-0.046*dot(q.xy + vec2(2, 1), q.xy + vec2(2, 1)))`,
        }),
    }),
    lights: [
        quadLight({
            name: 'window', at: [-4.6, 3.5, 1.4], u: [0.45, 0, 1.6], v: [0, 2.2, 0],
            color: [1, 0.81, 0.61], power: 4.4,
        }),
        quadLight({
            name: 'rim', at: [2.8, 2, -4], u: [0.6, 0, 0.42], v: [0, 2.6, 0],
            color: [1, 0.65, 0.36], power: 12,
        }),
        quadLight({
            name: 'strip', at: [4.4, 0.2, 2.5], u: [0.24, 0, -0.42], v: [0, 2.5, 0],
            color: [0.56, 0.76, 1], power: 1.8,
        }),
    ],
    sky: {type: 'gradient', top: [0.13, 0.17, 0.24], bottom: [0.009, 0.008, 0.007]},
    march: {epsilon: 0.000036, normalEpsilon: 0.00006, maxSteps: 480},
});
