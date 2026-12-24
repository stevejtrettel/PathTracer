import {scene, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio, metal, metals} from '../../../js/presets/index.js';

const radius = knob('windowRadius', {
    label: 'Window radius',
    min: 0.95,
    max: 2,
    step: 0.005,
    value: 1.73,
});
const gold = metal({specular: metals.gold, gloss: 0.76, roughness: 0.18});
const paint = gloss({diffuse: [0.42, 0.033, 0.068], gloss: 0.14, roughness: 0.19})
    .where(glsl`length(q) > ${radius} - 0.07`, gold);

export default scene({
    objects: [
        surface('decic', {
            shape: varieties.barthDecic({view: 'affine'}),
            clip: lib.ball({radius}),
            rotate: {axis: [0, 1, 0], angle: 31.7175},
            front: paint,
            back: paint,
        }),
    ],
    environment: portraitStudio({
        size: 1.7, color: [0.015, 0.013, 0.022], key: 10, rim: 19,
    }),
    march: {epsilon: 0.00006, maxSteps: 650},
});
