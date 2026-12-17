import {scene, solid, surface, lib, varieties, knob} from '../../../js/scenegen/index.js';
import {lapis, walnut, quadLight, sphereLight} from '../../../js/presets/index.js';

const radius = knob('nodeRadius', {
    label: 'Node radius',
    min: 0,
    max: 0.16,
    step: 0.001,
    value: 0.082,
});

// The 50 finite nodes lie on two concentric spheres. Cyclic permutations
// give the centers in one octant. Reflection supplies the other signs.
const phi = (1 + Math.sqrt(5)) / 2;
const cyclic = (x, y, z) => [[x, y, z], [y, z, x], [z, x, y]];
const centers = [
    // 30 on the unit sphere
    ...cyclic(1, 0, 0),
    ...cyclic(0.5 / phi, 0.5, phi / 2),

    // 20 at distance sqrt(3)
    [1, 1, 1],
    ...cyclic(0, 1 / phi, phi),
];
const nodes = centers
    .map(at => lib.ball({radius}).translate(at))
    .reduce((a, b) => a.union(b))
    .mirror('xyz');

const stone = lapis({
    scale: 0.49,
    calcite: 0.072,
    flecks: 1.68,
    pigment: [0.88, 1, 1.2],
    gloss: 0.092,
    roughness: 0.135,
});

export default scene({
    objects: [
        solid('nodes', {
            shape: nodes,
            material: walnut({scale: 0.32, gloss: 0.12, roughness: 0.16}),
        }),
        surface('barth', {
            shape: varieties.barthSextic({view: 'affine'}),
            clip: lib.ball({radius: 5}),
            front: stone,
            back: stone,
        }),
    ],

    lights: [
        quadLight({
            name: 'window', at: [1, 2, 5],
            u: [2, 0, 0], v: [0, 0.5, 0],
            power: 10, color: [1, 0.87, 0.82],
        }),
        quadLight({
            name: 'rim', at: [-4, 1.2, 0.5],
            u: [0, 0, 1.6], v: [0, 0.45, 0],
            power: 9, color: [0.37, 0.72, 1],
        }),
        quadLight({
            name: 'edge', at: [4, 1, -0.5],
            u: [0, 1.7, 0], v: [0, 0, 0.32],
            power: 14, color: [1, 0.53, 0.21],
        }),
        sphereLight({
            name: 'key', at: [1.9, 3.35, 1.85],
            radius: 0.52, power: 20, color: [1, 0.8, 0.63],
        }),
        quadLight({
            name: 'bounce', at: [0, -4, 3],
            u: [2, 0, 0], v: [0, 0.8, 0.8],
            power: 3, color: [1, 0.86, 0.66],
        }),
    ],
    sky: {type: 'gradient', top: [0.16, 0.18, 0.29], bottom: [0.006, 0.008, 0.02]},
    march: {epsilon: 0.00016},
});
