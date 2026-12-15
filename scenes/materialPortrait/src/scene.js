import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {
    walnut, maple, oak, burl,
    marble, concrete, granite, slate,
    agate, lapis, celadon, stoneware,
    studio,
} from '../../../js/presets/index.js';

const scale = knob('patternScale', {
    label: 'Pattern scale',
    min: 0.25,
    max: 3,
    value: 1,
});

const knot = lib.torusKnot({
    ringRadius: 0.48,
    orbitRadius: 0.2,
    tubeRadius: 0.135,
    turns: 2,
    twists: 3,
}).rotateY(30);

// The same trefoil appears in every cell. Rows run from back to front.
const rows = [
    [walnut, maple, oak, burl],
    [marble, concrete, granite, slate],
    [agate, lapis, celadon, stoneware],
];

// Repeat about the center, trim the fifth column, then center the four that remain.
const spacing = 1.72;
const grid = knot.repeat({spacing, limit: [2, 0, 1]})
    .intersect(lib.halfSpace({normal: [1, 0, 0]}).translate([1.5 * spacing, 0, 0]))
    .translate([spacing / 2, 0, 0]);

// Number the cells from 0 to 11 in the same order as the finishes.
const column = glsl`floor(q.x / ${spacing}) + 2.0`;
const row = glsl`round(q.z / ${spacing}) + 1.0`;
const index = glsl`int(${column} + 4.0 * (${row}))`;

// Start each pattern at the center of its own knot.
const samples = rows.flat().map((finish, i) => finish({
    scale,
    offset: [(i % 4 - 1.5) * spacing, 0, (Math.floor(i / 4) - 1) * spacing],
}));
const material = samples.reduceRight((base, sample, i) =>
    base.where(glsl`${index} == int(${i})`, sample));

export default scene({
    objects: [
        solid('knots', {
            at: [0, 0.335, 0],
            shape: grid,
            material,
        }),
    ],
    environment: studio({size: 1.6, color: [0.085, 0.095, 0.115]}),
});
