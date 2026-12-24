import {scene, solid, shapes, knob, trace} from '../../../js/scenegen/index.js';
import {gloss, matte, quadLight} from '../../../js/presets/index.js';
import source from './ford.glsl?raw';

const {ford} = shapes(source);
const order = knob('order', {
    label: 'Maximum denominator',
    type: 'int',
    min: 2,
    max: 48,
    value: 22,
});
const endpoints = knob('endpoints', {
    label: 'Include 0 and 1',
    type: 'bool',
    value: false,
});
const porcelain = gloss({diffuse: [0.84, 0.78, 0.67], gloss: 0.09, roughness: 0.045});

export default scene({
    objects: [solid('spheres', {
        shape: ford({order, endpoints}),
        material: porcelain,
    })],
    environment: [
        trace.halfSpace('table', {
            at: [0, 0, 0], normal: [0, 1, 0],
            material: matte({diffuse: [0.022, 0.026, 0.033]}),
        }),
        trace.halfSpace('wall', {
            at: [0, 0, -5], normal: [0, 0, 1],
            material: matte({diffuse: [0.033, 0.045, 0.06]}),
        }),
    ],
    lights: [
        quadLight({
            name: 'window', at: [-3.2, 2.4, 1.9], u: [0.54, 0.72, 0], v: [0, 0, 1.65],
            power: 12, color: [1, 0.91, 0.78],
        }),
        quadLight({
            name: 'rim', at: [3.25, 2.65, -1.8], u: [1.35, 0, 0], v: [0, 0.26, 0.32],
            power: 11, color: [0.68, 0.84, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.21, 0.26, 0.33], bottom: [0.025, 0.03, 0.04]},
    march: {epsilon: 0.000012, normalEpsilon: 0.000024, maxSteps: 480},
});
