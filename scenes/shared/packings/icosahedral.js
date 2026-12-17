import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, studio, sphereLight} from '../../../js/presets/index.js';
import source from './spherical.glsl?raw';

const {icosahedral} = shapes(source);
const steps = knob('steps', {
    label: 'Replacements',
    type: 'int',
    min: 0,
    max: 120,
    value: 60,
});
const width = knob('width', {
    label: 'Tube radius',
    min: 0.0002,
    max: 0.012,
    step: 0.0001,
    value: 0.0018,
});

export const icosahedralPacking = scene({
    objects: [
        solid('packing', {
            shape: icosahedral({steps, width}),
            material: gloss({diffuse: [0.8, 0.73, 0.6], gloss: 0.085, roughness: 0.23}),
        }).rotateX(31.717474),
    ],
    lights: [
        sphereLight({name: 'key', at: [-2, 2.4, 2], radius: 1.25, power: 9, color: [1, 0.87, 0.71]}),
        sphereLight({name: 'rim', at: [3, -0.8, 0.3], radius: 0.98, power: 5, color: [0.58, 0.79, 1]}),
    ],
    environment: studio({floor: -3, color: [0.035, 0.087, 0.16]}).environment,
    march: {epsilon: 0.000006, normalEpsilon: 0.000012, maxSteps: 600},
});
