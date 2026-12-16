import {scene, solid, shapes, knob, trace} from '../../../js/scenegen/index.js';
import {metal, metals, matte, quadLight} from '../../../js/presets/index.js';
import source from './mirrors.glsl?raw';

const {mirrors} = shapes(source);
const rise = knob('rise', {
    label: 'Mirror curvature', min: 0, max: 0.24, value: 0.115,
});
const shift = knob('shift', {
    label: 'Hyperbolic translation', min: -1.2, max: 1.2, value: 0,
});

export default scene({
    objects: [
        solid('heptagons', {
            shape: mirrors({rise, shift}),
            material: metal({specular: metals.silver, roughness: 0.17}),
        }),
    ],
    environment: trace.halfSpace('backing', {
        at: [0, 0, -0.01], normal: [0, 0, 1],
        material: matte({diffuse: [0.009, 0.009, 0.012]}),
    }),
    lights: [
        quadLight({
            name: 'window', at: [-2.9, -2.3, 1.8],
            u: [0.48, 0, 0.72], v: [0, 2.55, 0],
            power: 3.8, color: [1, 0.87, 0.72],
        }),
        quadLight({
            name: 'strip', at: [1.2, -3.3, 1.4],
            u: [2.5, 0, 0], v: [0, 0.14, 0.28],
            power: 1.6, color: [0.73, 0.86, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.42, 0.46, 0.52], bottom: [0.004, 0.005, 0.008]},
    march: {epsilon: 0.000012, normalEpsilon: 0.000024, maxSteps: 400},
});
