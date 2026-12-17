// Read across each row. The first four have finite cells and vertices.
// In the remaining figures at least one of those sites lies at infinity.
import {scene, solid, honeycomb, knob} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

const symbols = [
    [4, 3, 5], [5, 3, 4], [5, 3, 5], [3, 5, 3], [3, 3, 6],
    [4, 3, 6], [5, 3, 6], [6, 3, 3], [6, 3, 4], [6, 3, 5],
    [3, 4, 4], [4, 4, 3], [6, 3, 6], [4, 4, 4], [3, 6, 3],
];

const cut = knob('cut', {
    label: 'Ball radius',
    min: 0.7,
    max: 0.94,
    value: 0.88,
    step: 0.005,
});
const edges = knob('edges', {
    label: 'Edge radius',
    min: 0.015,
    max: 0.15,
    value: 0.052,
    step: 0.005,
});

const objects = symbols.map((symbol, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const diffuse = [[0.90, 0.56, 0.21], [0.10, 0.53, 0.55], [0.69, 0.59, 0.87]][row];
    return solid('net' + symbol.join(''), {
        at: [2*(col - 2), 2*(1 - row), 0],
        shape: honeycomb(symbol, {cut}).skeleton({edges}),
        rotate: {axis: [1, 2, 0], angle: 24},
        material: gloss({diffuse, gloss: 0.12, roughness: 0.18}),
    });
});

export default scene({
    objects,
    lights: [
        sphereLight({name: 'key', at: [-4, 8, 5], radius: 4, power: 5, color: [1, 0.94, 0.86]}),
        sphereLight({name: 'rim', at: [5, 6, -3], radius: 2.4, power: 6, color: [0.8, 0.9, 1]}),
    ],
    sky: {type: 'gradient', top: [0.32, 0.39, 0.52], bottom: [0.04, 0.05, 0.08]},
    march: {epsilon: 0.0001, maxSteps: 380},
});
