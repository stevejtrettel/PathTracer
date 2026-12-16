import {scene, group, solid, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, glass, portraitStudio} from '../../../js/presets/index.js';
import {upper, lower, crossing} from './lines.js';

const pick = knob('pick', {
    label: 'Gold line', type: 'int', min: 0, max: 6, value: 0,
    choices: ['All', '1', '2', '3', '4', '5', '6'],
});
const sheet = knob('sheet', {label: 'Show cubic', type: 'bool', value: false});
const turn = knob('turn', {label: 'Turn (°)', min: -180, max: 180, value: 65});

const crystal = knob('crystal', {label: 'Glass sphere', type: 'bool', value: false});
const silver = metal({specular: metals.silver, gloss: 0.86, roughness: 0.13});
const window = lib.ball({radius: 0.375});
const gold = metal({specular: metals.gold, gloss: 0.65, roughness: 0.19});
const blue = metal({specular: [0.04, 0.48, 0.76], gloss: 0.67, roughness: 0.19});
const red = gloss({diffuse: [0.88, 0.045, 0.016], gloss: 0.15, roughness: 0.16});
const porcelain = gloss({diffuse: [0.78, 0.68, 0.52], roughness: 0.23});

const selected = i => glsl`${pick} == int(${i + 1})`;
const join = (a, b) => a.union(b);
const visible = (shape, i) => shape.modify(glsl`(${pick} == 0 || ${selected(i)}) ? d : 1.0`);
const gilded = upper.map((line, i) =>
    visible(lib.line({...line, radius: 0.005}), i)
).reduce(join);
const blued = lower.map(line => lib.line({...line, radius: 0.005})).reduce(join);

// One row of five beads follows each selectable gold line.
const bead = lib.ball({radius: 0.0105});
const beads = upper.map((line, i) => {
    const row = lower.filter((_, j) => j !== i)
        .map(other => bead.translate(crossing(line, other))).reduce(join);
    return visible(row, i);
}).reduce(join);

let finish = blue;
lower.forEach(({point, dir}, i) => {
    finish = finish.where(glsl`${selected(i)} &&
        length(cross(q - ${point}, ${dir})) < 0.0052`, red);
});

const model = group('model', [
    solid('gold', {shape: gilded, clip: window, material: gold}),
    solid('blue', {shape: blued, clip: window, material: finish}),
    solid('crossings', {shape: beads, material: silver}),
    solid('sphere', {
        shape: lib.ball({radius: 0.393}).modify(glsl`${crystal} ? d : 1.0`),
        material: glass({ior: 1.35, roughness: 0.006}),
    }),
    surface('clebsch', {
        shape: varieties.clebschCubic(),
        clip: window,
        keep: glsl`${sheet}`,
        front: porcelain,
        back: porcelain,
    }),
]);

export default scene({
    objects: [model.rotateX(10).rotateY(turn)],
    environment: portraitStudio({size: 0.4, color: [0.022, 0.035, 0.07], key: 10}),
    march: {epsilon: 0.000025, maxSteps: 550},
});
