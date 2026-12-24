import {scene, solid, shapes, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal} from '../../../js/presets/index.js';
import source from './cities.glsl?raw';

const {cities} = shapes(source);

const squares = knob('squareRise', {
    label: 'Square ramparts',
    min: 0.08,
    max: 0.7,
    value: 0.27,
});
const pentagons = knob('pentagonRise', {
    label: 'Pentagonal ramparts',
    min: 0.08,
    max: 0.7,
    value: 0.31,
});
const towers = knob('cityTowers', {
    type: 'bool',
    label: 'Towers',
    value: false,
});
const wire = knob('bridgeRadius', {
    label: 'Bridge radius',
    min: 0,
    max: 0.09,
    step: 0.002,
    value: 0.012,
});
const bend = knob('bend', {
    label: 'Bend view',
    min: -0.85,
    max: 0.85,
    value: 0,
});
const cut = knob('cut', {
    label: 'Lowest height',
    min: 0.002,
    max: 0.38,
    step: 0.001,
    value: 0.003,
});

const slate = gloss({diffuse: [0.018, 0.075, 0.13], gloss: 0.07, roughness: 0.19});
const ivory = gloss({diffuse: [0.82, 0.69, 0.48], gloss: 0.05, roughness: 0.23});
const gold = metal({specular: [0.95, 0.62, 0.14], gloss: 0.74, roughness: 0.21});
const copper = metal({specular: [0.82, 0.25, 0.10], gloss: 0.74, roughness: 0.19});

export default scene({
    objects: [
        solid('walls', {
            shape: cities({squares, pentagons, wire, towers, bend, cut}),
            material: copper
                .where(glsl`partData == 2`, gold)
                .where(glsl`partData == 1`, ivory)
                .where(glsl`partData == 0`, slate),
        }),
        solid('floor', {
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: gloss({
                diffuse: glsl`cityFloor(q.xy, ${bend})`,
                gloss: 0.035,
                roughness: 0.2,
            }),
        }),
    ],
    lights: [
        sphereLight({at: [-2, -2, 4], radius: 1.7, power: 6, color: [1, 0.84, 0.65]}),
    ],
    sky: {type: 'gradient', top: [0.71, 0.84, 1], bottom: [0.42, 0.37, 0.32]},
    // At the default cutoff the finest bridges have radius z*sinh(0.012)
    // or about 0.000036 in world coordinates.
    march: {epsilon: 0.000015, normalEpsilon: 0.00003, maxSteps: 900},
});
