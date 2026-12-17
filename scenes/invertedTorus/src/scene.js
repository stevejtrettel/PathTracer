// With R = 1 and r = 3/8, the inversion centre meets the torus at
// offsets 5/8 and 11/8. The sphere cuts a window into the unbounded sheet.
import {scene, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, metal, gloss} from '../../../js/presets/index.js';

const offset = knob('torusOffset', {
    label: 'Offset',
    min: 0,
    max: 2,
    step: 0.005,
    value: 0.625,
});
const cut = knob('cutRadius', {
    label: 'Window radius',
    min: 1.7,
    max: 4,
    step: 0.01,
    value: 2.35,
});
const copper = metal({specular: [0.95, 0.47, 0.24], gloss: 0.61, roughness: 0.22});
const face = diffuse => gloss({diffuse, gloss: 0.13, roughness: 0.16})
    .where(glsl`length(q) > ${cut} - 0.05`, copper);

export default scene({
    objects: [
        surface('inversion', {
            shape: varieties.invertedTorus({params: {offset}}),
            rotate: {axis: [1, -0.37, 0.48], angle: 51},
            clip: lib.ball({radius: cut}),
            front: face([0.81, 0.63, 0.41]),
            back: face([0.42, 0.044, 0.026]),
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-4, 5, 5], radius: 2.8, power: 6, color: [1, 0.9, 0.75]}),
        sphereLight({name: 'rim', at: [3, 6.8, -3], radius: 2.2, power: 11, color: [0.63, 0.83, 1]}),
        sphereLight({name: 'fill', at: [4, -4, 3], radius: 2.1, power: 2.5}),
    ],
    sky: {type: 'gradient', top: [0.22, 0.32, 0.4], bottom: [0.019, 0.029, 0.052]},
    march: {epsilon: 0.00005, maxSteps: 500},
});
