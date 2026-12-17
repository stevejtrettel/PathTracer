import {scene, solid, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, sphereLight} from '../../../js/presets/index.js';

const steps = knob('steps', {
    label: 'Replacements',
    type: 'int',
    min: 0,
    max: 60,
    value: 9,
});
const cut = knob('cut', {
    label: 'Section height',
    min: -0.8,
    max: 0.8,
    value: 0.19,
});

const gold = metal({specular: [1, 0.61, 0.24], gloss: 0.45, roughness: 0.25});
const porcelain = gloss({diffuse: [0.027, 0.15, 0.23], gloss: 0.09, roughness: 0.22});
const ink = gloss({diffuse: [0.008, 0.018, 0.036], gloss: 0.008, roughness: 0.4});

export default scene({
    objects: [
        solid('section', {
            shape: lib.soddyLimit({steps, cut}),
            material: porcelain.where(glsl`q.z > ${cut} - 0.0001`, gold),
        }),
        solid('wall', {
            at: [0, 0, -1.12],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: ink,
        }),
    ],
    lights: [
        sphereLight({at: [-2, 2, 3.8], radius: 1.95, power: 2.8}),
    ],
    sky: {type: 'gradient', top: [0.9, 0.94, 1], bottom: [0.18, 0.23, 0.32]},
    march: {epsilon: 0.00002, normalEpsilon: 0.00004, maxSteps: 360},
});
