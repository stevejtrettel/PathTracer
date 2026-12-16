import {scene, solid, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {celadon, metal, metals, portraitStudio} from '../../../js/presets/index.js';

const angle = knob('turn', {
    label: 'Turn (°)', min: 0, max: 360/7, step: 0.01, value: 12.86,
});
const size = knob('scale', {
    label: 'Surface scale', min: 0.45, max: 1.45, step: 0.01, value: 0.77,
});

// Fold toward the nearest of the seven mirror planes, spaced π/7 apart.
const stripe = glsl`abs(opRadialZ(q, 14.0).y) < 0.009`;
const gold = metal({specular: metals.gold, gloss: 0.76, roughness: 0.19});
const paint = celadon({scale: 0.7, roughness: 0.18})
    .where(glsl`${stripe} || length(q) > 1.684`, gold);

export default scene({
    objects: [
        solid('septic', {
            shape: varieties.Labs7({view: 'affine'}).scale(size)
                .shell(0.005)
                .intersect(lib.ball({radius: 1.7})),
            rotate: {axis: [0, 0, 1], angle},
            material: paint,
        }),
    ],
    environment: portraitStudio({
        size: 1.7, color: [0.025, 0.028, 0.04], key: 7, rim: 15,
    }),
    march: {epsilon: 0.00006, maxSteps: 650},
});
