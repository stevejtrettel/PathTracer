import {scene, solid, lib, trace, knob, glsl} from '../../../js/scenegen/index.js';
import {marble, matte, gloss, metal, metals, sphereLight} from '../../../js/presets/index.js';
import {dish} from '../../shared/studies/dishStudy.js';

const scale = knob('cellSize', {
    label: 'Fragment size',
    min: 0.12,
    max: 0.65,
    value: 0.35,
});
const width = knob('crackWidth', {
    label: 'Gap',
    min: 0.002,
    max: 0.035,
    step: 0.001,
    value: 0.012,
});
const depth = knob('crackDepth', {
    label: 'Depth',
    min: 0,
    max: 0.09,
    step: 0.001,
    value: 0.026,
});
const seed = knob('fractureSeed', {
    label: 'Seed',
    min: 0,
    max: 10,
    value: 0.73,
});
const cut = {scale, width, seed};

const gold = metal({specular: metals.gold, roughness: 0.24});
const ring = lib.torus({ringRadius: 0.445, tubeRadius: 0.215});
const glaze = gloss({diffuse: [0.018, 0.115, 0.127], roughness: 0.145});
const rows = [
    [dish, marble({scale: 1.6}), 0.19],
    [ring, glaze, 0.216],
];

// The blank, shallow cracks, cracks filled with gold, and cracks cut right through.
function samples(blank, finish) {
    const cracked = blank.crack({...cut, depth});
    const gilded = finish
        .where(glsl`crackEdge(q, ${scale}, ${seed}) < 0.5*${width} && ${depth} > 0.0`, gold);
    return [
        [blank, finish],
        [cracked, finish],
        [cracked, gilded],
        [blank.crack({...cut, through: true}), finish],
    ];
}

export default scene({
    objects: rows.flatMap(([blank, finish, height], j) =>
        samples(blank, finish).map(([shape, material], i) =>
            solid('piece' + j + '_' + i, {
                shape,
                material,
                at: [(i - 1.5)*1.52, j ? -0.79 : 0.79, height],
            }))),
    lights: [
        sphereLight({name: 'key', at: [-6, -2, 5], radius: 2, power: 8, color: [1, 0.91, 0.78]}),
        sphereLight({name: 'rim', at: [6, 3, 3], radius: 1.85, power: 5, color: [0.74, 0.85, 1]}),
    ],
    environment: trace.halfSpace('paper', {
        normal: [0, 0, 1],
        material: matte({diffuse: [0.12, 0.11, 0.098]}),
    }),
    sky: {type: 'gradient', top: [0.55, 0.62, 0.72], bottom: [0.21, 0.18, 0.16]},
    march: {epsilon: 0.00006},
});
