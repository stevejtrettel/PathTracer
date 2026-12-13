// A Goursat quartic. Six openings appear between the eight rounded lobes.
import {scene, solid, variety, knob, glsl, choose} from '../../../js/scenegen/index.js';
import {curvature as geo, diverging, isolines, gloss, metal, metals, studio} from '../../../js/presets/index.js';

const opening = knob('opening', {label: 'Piercing', min: 0.4, max: 0.77, value: 0.62});
const width = knob('gilding', {label: 'Gold line width', min: 0, max: 0.18, value: 0.075});
const bands = knob('bands', {label: 'Bands', type: 'int', min: 1, max: 10, value: 4});
const glaze = diverging(geo.shapeIndex, {
    negative: [0.003,0.018,0.08], zero: [0.008,0.095,0.28], positive: [0.91,0.85,0.69],
});
const paint = choose(
    [isolines(glsl`float(${bands})*${geo.shapeIndex}`, {width}),
        metal({specular: metals.gold, gloss: 0.68, roughness: 0.18})],
    gloss({diffuse: glaze, gloss: 0.11, roughness: 0.14}),
);

export default scene({
    objects: [solid('porcelain', {
        shape: variety('x^4+y^4+z^4-1.25*(x^2+y^2+z^2)+t', {params: {t: opening}}),
        // Minimise in x and z to find the lowest y as the level moves.
        at: [0, glsl`sqrt(0.625+sqrt(1.171875-${opening})) - 1.414`, 0],
        rotate: {axis: [0,1,0], angle: 28},
        material: paint,
    })],
    ...studio({floor: -1.414, size: 1.6, color: [0.025,0.036,0.056]}),
    march: {epsilon: 0.00005, maxSteps: 600},
});
