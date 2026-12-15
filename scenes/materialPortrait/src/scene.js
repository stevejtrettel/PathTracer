import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {
    walnut,
    maple,
    oak,
    burl,
    marble,
    agate,
    granite,
    slate,
    concrete,
    lapis,
    celadon,
    stoneware,
    studio,
} from '../../../js/presets/index.js';

const finishes = {
    agate,
    lapis,
    marble,
    granite,
    slate,
    concrete,
    walnut,
    maple,
    oak,
    burl,
    celadon,
    stoneware,
};
const selection = knob('finish', {
    type: 'int',
    label: 'Material',
    min: 0,
    max: 11,
    value: 0,
    choices: Object.keys(finishes),
});
const scale = knob('patternScale', {
    label: 'Pattern scale',
    min: 0.25,
    max: 3,
    value: 1,
});
const samples = Object.values(finishes).map((make) => make({scale}));
const selected = samples.reduceRight((base, sample, i) =>
    base.where(glsl`${selection} == int(${i})`, sample));

const knot = lib
    .torusKnot({
        ringRadius: 1.15,
        orbitRadius: 0.48,
        tubeRadius: 0.32,
        turns: 2,
        twists: 3,
    })
    .rotate([0, 1, 0], 30);

export default scene({
    objects: [
        solid('trefoil', {
            at: [0, 0.8, 0],
            shape: knot,
            material: selected,
        }),
    ],
    environment: studio(),
});
