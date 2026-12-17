import {scene, solid, knob, shapes, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, sphereLight} from '../../../js/presets/index.js';
import source from './lotus.glsl?raw';

const {lotus} = shapes(source);

const arcRadius = knob('arcRadius', {
    label: 'Petal arc radius',
    min: 0.59,
    max: 0.94,
    step: 0.005,
    value: 0.74,
});

const enamel = diffuse => gloss({diffuse, gloss: 0.055, roughness: 0.18});
const gold = metal({specular: [1, 0.64, 0.2], gloss: 0.58, roughness: 0.24});

export default scene({
    objects: [
        solid('flowers', {
            shape: lotus({arcRadius}),
            material: enamel([0.007, 0.052, 0.085])
                .where(glsl`partData == 4`, enamel([0.45, 0.015, 0.043]))
                .where(glsl`partData == 3`, enamel([0.95, 0.19, 0.15]))
                .where(glsl`partData == 2`, gold)
                .where(glsl`partData == 1`, enamel([0.99, 0.4, 0.04])),
        }),
        solid('rim', {
            shape: lib.torus({ringRadius: 1.005, tubeRadius: 0.027}),
            material: gold,
        }),
        solid('cloth', {
            at: [0, 0, -0.067],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: gloss({diffuse: [0.014, 0.028, 0.048], gloss: 0.004, roughness: 0.45}),
        }),
    ],
    lights: [
        sphereLight({at: [-2, 2, 3.4], radius: 1.8, power: 2.2}),
    ],
    sky: {type: 'gradient', top: [0.85, 0.9, 1], bottom: [0.24, 0.18, 0.15]},
    march: {epsilon: 0.00004, maxSteps: 200},
});
