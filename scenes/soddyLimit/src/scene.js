import {scene, solid, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {metal, slate, studio} from '../../../js/presets/index.js';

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
const stone = slate({scale: 1.7, contrast: 1.3, roughness: 0.32, gloss: 0.056});

// Seat the cut sphere on the inner edge of a gold ring.
const height = 0.055 + Math.sqrt(1.055**2 - 0.42**2);

export default scene({
    objects: [
        solid('section', {
            at: [0, height, 0],
            rotate: {axis: [1, 0, 0], angle: -90},
            shape: lib.soddyLimit({steps, cut}),
            material: stone.where(glsl`q.z > ${cut} - 0.0001`, gold),
        }),
        solid('stand', {
            at: [0, 0.055, 0],
            shape: lib.torus({ringRadius: 0.42, tubeRadius: 0.055}),
            material: gold,
        }),
    ],
    environment: studio({size: 1.2, color: [0.2, 0.155, 0.115]}),
    march: {epsilon: 0.00002, normalEpsilon: 0.00004, maxSteps: 480},
});
