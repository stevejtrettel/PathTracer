import {scene, solid, shapes, knob, glsl, trace} from '../../../js/scenegen/index.js';
import {gloss, matte, metal, metals, quadLight} from '../../../js/presets/index.js';
import source from './packing.glsl?raw';

const {gaussian} = shapes(source);
const limit = knob('limit', {
    label: 'Maximum denominator norm',
    type: 'int',
    min: 2,
    max: 64,
    value: 26,
});
const jade = gloss({diffuse: [0.019, 0.126, 0.141], gloss: 0.045, roughness: 0.176});
const copper = metal({specular: metals.copper, roughness: 0.21});

export default scene({
    objects: [
        solid('horoballs', {
            shape: gaussian({limit}),
            material: jade.where(glsl`partData == 4`, copper),
        }),
    ],
    environment: trace.halfSpace('boundary', {
        at: [0, 0, 0], normal: [0, 0, 1],
        material: matte({diffuse: [0.014, 0.02, 0.028]}),
    }),
    lights: [
        quadLight({name: 'overhead', at: [0, 1.8, 2.1], u: [0.9, 0, 0], v: [0, 0.24, -0.12],
            power: 3.1, color: [1, 0.94, 0.88]}),
        quadLight({name: 'window', at: [-1.45, 0.75, 1.5], u: [0.17, 0, 0.2], v: [0, 1.25, 0],
            power: 12, color: [1, 0.88, 0.72]}),
        quadLight({name: 'strip', at: [1.42, 1.15, 0.94], u: [0.072, 0, -0.12], v: [0, 0.9, 0],
            power: 6.9, color: [0.66, 0.8, 1]}),
    ],
    sky: {type: 'gradient', top: [0.23, 0.26, 0.31], bottom: [0.045, 0.052, 0.062]},
    march: {epsilon: 0.000009, normalEpsilon: 0.000018, maxSteps: 350},
});
