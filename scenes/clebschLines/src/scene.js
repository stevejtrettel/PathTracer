import {scene, solid, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio, metal, metals, slate} from '../../../js/presets/index.js';
import {lines} from './lines.js';

const width = knob('lineWidth', {
    label: 'Inlay width',
    min: 0,
    max: 0.018,
    step: 0.0005,
    value: 0.009,
});

const gold = metal({specular: metals.gold, gloss: 0.78, roughness: 0.19});
let paint = gloss({diffuse: [0.88, 0.81, 0.68], gloss: 0.12, roughness: 0.15});

// With a unit direction, the cross product gives the distance to the line.
for (const {point, dir} of lines) {
    paint = paint.where(glsl`length(cross(q - ${point}, ${dir})) < ${width}`, gold);
}

// The dark glaze runs around the entire spherical cut on both faces.
const edge = gloss({diffuse: [0.014, 0.009, 0.007], gloss: 0.08, roughness: 0.24});
const bordered = paint.where(glsl`length(q) > 1.026`, edge);

export default scene({
    objects: [
        solid('plinth', {
            at: [0, -1.04, 0],
            shape: lib.cylinder({radius: 0.74, halfHeight: 0.14, rounding: 0.018}),
            material: slate({scale: 0.7, roughness: 0.24})
                .where(glsl`abs(q.y + 0.085) < 0.011`, gold),
        }),
        surface('clebsch', {
            shape: varieties.clebschCubic(),
            clip: lib.ball({radius: 1.05}),
            rotate: {axis: [1, 2, 0], angle: -46},
            front: bordered,
            back: bordered,
        }).rotateY(12),
    ],
    environment: portraitStudio({
        floor: -1.18, color: [0.08, 0.063, 0.053], key: 6,
    }),
    march: {epsilon: 0.00006, maxSteps: 650},
});
