import {scene, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
import {walnut, celadon, matte, sphereLight} from '../../../js/presets/index.js';

// Two materials, each shown on the same blank and the same three cuts.
const depth = knob('cutDepth', {
    label: 'Shallow cut limit',
    min: 0,
    max: 0.09,
    step: 0.001,
    value: 0.024,
});
const erosion = knob('erosion', {
    label: 'Lattice erosion',
    min: 0.1,
    max: 1,
    value: 0.81,
});
const scale = knob('cellSize', {
    label: 'Lattice spacing',
    min: 0.08,
    max: 0.5,
    value: 0.33,
});
const lattice = {scale, octaves: 3, erosion, seed: 3.7, blend: 0.13};

const blank = lib.cylinder({radius: 0.62, halfHeight: 0.158, rounding: 0.094})
    .rotate([1, 0, 0], 90)
    .subtract(lib.ball({radius: 0.47}).translate([0, 0, 0.48]), {blend: 0.07});
const samples = [
    blank,
    blank.carve({...lattice, depth}),
    blank.carve(lattice),
    blank.carve({...lattice, scale: 0.105, octaves: 2, erosion: 0.62, depth}),
];

export default scene({
    objects: [celadon(), walnut()].flatMap((material, j) => samples.map((shape, i) =>
        solid('sample' + j + '_' + i, {
            at: [(i - 1.5)*1.48, j ? -0.76 : 0.76, 0.159],
            shape,
            material,
        }))),
    lights: [
        sphereLight({name: 'key', at: [-5, -2.5, 4.6], radius: 1.95, power: 6.8, color: [1, 0.91, 0.81]}),
        sphereLight({name: 'rim', at: [5, 3, 3], radius: 1.75, power: 4.6, color: [0.74, 0.86, 1]}),
    ],
    environment: trace.halfSpace('paper', {
        normal: [0, 0, 1],
        material: matte({diffuse: [0.1, 0.092, 0.085]}),
    }),
    sky: {type: 'gradient', top: [0.52, 0.63, 0.76], bottom: [0.21, 0.18, 0.16]},
    march: {epsilon: 0.00008},
});
