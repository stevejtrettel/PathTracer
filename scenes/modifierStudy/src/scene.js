import {scene, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
import {metal, metals, matte, sphereLight, gloss} from '../../../js/presets/index.js';
import {dish} from '../../shared/studies/dishStudy.js';

const knot = lib.torusKnot({
    ringRadius: 0.414,
    orbitRadius: 0.178,
    tubeRadius: 0.117,
    turns: 2,
    twists: 3,
}).rotate([0, 1, 0], 30).rotate([1, 0, 0], 90);

const hammerScale = knob('hammerScale', {
    label: 'Hammer spacing',
    min: 0.035,
    max: 0.22,
    value: 0.12,
});
const spacing = knob('spacing', {
    label: 'Flute spacing',
    min: 0.04,
    max: 0.2,
    value: 0.085,
});
const lattice = {scale: 0.16, octaves: 3, erosion: 0.68, blend: 0.12, seed: 4};

// The knot returns 0.28 times its section distance. Scale offsets in
// that field accordingly. Sphere subtraction uses its own distance.
const cuts = (s, weight) => [
    s,
    s.hammer({scale: hammerScale, depth: 0.014*weight}),
    s.flute({direction: [3, 1, 0], spacing, depth: 0.014*weight}),
    s.carve(lattice),
];

export default scene({
    objects: [dish, knot].flatMap((s, j) => cuts(s, j ? 0.28 : 1).map((shape, i) =>
        solid('sample' + j + '_' + i, {
            at: [(i - 1.5)*1.5, j ? -0.78 : 0.78, j ? 0.3 : 0.19],
            shape,
            material: j
                ? gloss({diffuse: [0.18, 0.46, 0.45], roughness: 0.14})
                : metal({specular: metals.bronze, roughness: 0.28}),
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
