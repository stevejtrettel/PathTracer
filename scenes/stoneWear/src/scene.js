import {scene, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
import {marble, matte, gloss, sphereLight} from '../../../js/presets/index.js';

// Columns: untouched, even wear, horizontal beds, tilted beds.
// The same field crosses the outside and the bore of the marble block.
const scale = knob('wearScale', {
    label: 'Feature size',
    min: 0.10,
    max: 0.55,
    value: 0.25,
});
const depth = knob('wearDepth', {
    label: 'Wear depth',
    min: 0,
    max: 0.085,
    step: 0.001,
    value: 0.055,
});
const layers = knob('layerStrength', {
    label: 'Layer strength',
    min: 0,
    max: 1,
    value: 1,
});
const seed = knob('wearSeed', {
    label: 'Seed',
    min: 0,
    max: 10,
    value: 0,
});
const wear = {scale, depth, seed};

const bore = lib.cylinder({radius: 0.325, halfHeight: 0.6, rounding: 0}).rotate([1, 0, 0], 90);
const block = lib.box({halfSize: [0.56, 0.56, 0.3]}).round(0.018).subtract(bore);
const rows = [
    [block, 0.319, marble({scale: 1.65})],
    [lib.ball({radius: 0.59}), 0.591, matte({diffuse: [0.71, 0.33, 0.155]})],
    [
        lib.torus({ringRadius: 0.445, tubeRadius: 0.205}),
        0.206,
        gloss({diffuse: [0.11, 0.32, 0.29], roughness: 0.28}),
    ],
];

function samples(shape) {
    return [
        shape,
        shape.weather({...wear, layers: 0}),
        shape.weather({...wear, layers}),
        shape.weather({...wear, layers, direction: [2, -1, 1]}),
    ];
}

export default scene({
    objects: rows.flatMap(([blank, height, material], j) => samples(blank).map((shape, i) =>
        solid('sample' + j + '_' + i, {
            at: [(i - 1.5)*1.53, (1 - j)*1.68 - (j === 1 ? 0.17 : 0), height],
            shape,
            material,
        }))),
    lights: [
        sphereLight({name: 'key', at: [-6, 1.5, 4.5], radius: 1.8, power: 9, color: [1, 0.91, 0.78]}),
        sphereLight({name: 'rim', at: [6, -3, 3.1], radius: 1.85, power: 6, color: [0.74, 0.85, 1]}),
    ],
    environment: trace.halfSpace('paper', {
        normal: [0, 0, 1],
        material: matte({diffuse: [0.065, 0.072, 0.082]}),
    }),
    sky: {type: 'gradient', top: [0.46, 0.57, 0.69], bottom: [0.18, 0.15, 0.12]},
    march: {epsilon: 0.00005},
});
