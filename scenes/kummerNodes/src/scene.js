import {scene, surface, lib, varieties, knob, glsl, solid} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio, metal, metals} from '../../../js/presets/index.js';

const radius = knob('nodeRadius', {
    label: 'Pearl radius',
    min: 0,
    max: 0.14,
    step: 0.002,
    value: 0.075,
});

// For μ² = 3/2, reflection in x and y gives eight nodes above z = 0.
// Exchange x and y and reverse z for the other eight.
const a = Math.SQRT1_2;
const upper = [[0, a, 1], [a/2, 3*a/2, 0.5], [0, a/2, 0.25]];
const centers = [...upper, ...upper.map(([x, y, z]) => [y, x, -z])];
const pearls = centers.map(at => lib.ball({radius}).translate(at))
    .reduce((a, b) => a.union(b)).mirror('xy');
const pearl = gloss({diffuse: [0.96, 0.83, 0.65], gloss: 0.16, roughness: 0.16});
const gold = metal({specular: metals.gold, gloss: 0.76, roughness: 0.18});
const paint = gloss({diffuse: [0.008, 0.086, 0.11], gloss: 0.075, roughness: 0.28})
    .where(glsl`length(q) > 1.79`, gold);
const rotate = {axis: [1, 2, 0], angle: 63};

export default scene({
    objects: [
        solid('pearls', {
            shape: pearls,
            material: pearl,
            rotate,
        }),
        surface('kummer', {
            shape: varieties.kummer({view: 'affine', params: {muSqr: 1.5}}),
            clip: lib.ball({radius: 1.83}),
            rotate,
            front: paint,
            back: paint,
        }),
    ],
    environment: portraitStudio({
        size: 1.8, color: [0.09, 0.095, 0.11], rim: 20,
    }),
    march: {epsilon: 0.00006, maxSteps: 650},
});
