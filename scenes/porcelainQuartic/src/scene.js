import {scene, solid, variety, knob, glsl} from '../../../js/scenegen/index.js';
import {
    curvature, diverging, isolines, gloss, metal, metals, windowRoom, walnut,
} from '../../../js/presets/index.js';

// Increasing the constant term opens six passages between the eight lobes.
const opening = knob('opening', {
    label: 'Piercing',
    min: 0.4,
    max: 0.77,
    value: 0.62,
});
const width = knob('gilding', {
    label: 'Gold line width',
    min: 0,
    max: 0.18,
    value: 0.075,
});
const bands = knob('bands', {
    label: 'Bands',
    type: 'int',
    min: 1,
    max: 10,
    value: 4,
});

const glaze = diverging(curvature.shapeIndex, {
    negative: [0.003, 0.018, 0.08],
    zero: [0.008, 0.095, 0.28],
    positive: [0.91, 0.85, 0.69],
});
const paint = gloss({diffuse: glaze, gloss: 0.11, roughness: 0.14})
    .where(
        isolines(glsl`float(${bands})*${curvature.shapeIndex}`, {width}),
        metal({specular: metals.gold, gloss: 0.68, roughness: 0.18}),
    );

export default scene({
    objects: [
        solid('porcelain', {
            shape: variety('x^4+y^4+z^4-1.25*(x^2+y^2+z^2)+t', {params: {t: opening}}),
            // Complete the squares in x², y² and z². Each contributes 0.625².
            // The lowest point has x² = z² = 0.625.
            at: [0, glsl`sqrt(0.625 + sqrt(1.171875 - ${opening}))`, 0],
            rotate: {axis: [0, 1, 0], angle: 28},
            material: paint,
        }),
    ],
    environment: windowRoom({
        table: walnut({scale: 1.8, roughness: 0.28}),
        size: 1.6,
        windowZ: 1.2,
        power: 8,
    }),
    march: {epsilon: 0.00005, maxSteps: 600},
});
