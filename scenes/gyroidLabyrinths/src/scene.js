import {scene, solid, lib, varieties, variety, knob} from '../../../js/scenegen/index.js';
import {celadon, metal, portraitStudio} from '../../../js/presets/index.js';

// Opposite signs of the Fourier approximation. Offsetting the levels
// opens a gap so that both networks are visible.
const gap = knob('gap', {
    label: 'Level offset',
    min: 0.1,
    max: 0.95,
    value: 0.72,
});
const cut = knob('cut', {
    label: 'Cut height',
    min: -1.6,
    max: 1.6,
    value: 0.37,
});
const ball = lib.ball({radius: 1.56});
const lower = lib.halfSpace({normal: [0, 1, 0]}).translate([0, cut, 0]);
const negative = variety('sin(x)*cos(y)+sin(y)*cos(z)+sin(z)*cos(x)+offset', {
    params: {offset: gap},
}).scale(0.29);
const positive = varieties.gyroid({level: gap}).scale(0.29);

export default scene({
    objects: [
        solid('ceramic', {
            shape: negative.intersect(ball, {blend: 0.012}),
            material: celadon({scale: 0.95, roughness: 0.19}),
        }),
        solid('copper', {
            shape: ball.subtract(positive).intersect(lower, {blend: 0.012}),
            material: metal({specular: [0.96, 0.32, 0.13], roughness: 0.23, gloss: 0.72}),
        }),
    ],
    environment: portraitStudio({size: 1.65, color: [0.05, 0.032, 0.025]}),
    march: {epsilon: 0.00004, maxSteps: 800},
});
