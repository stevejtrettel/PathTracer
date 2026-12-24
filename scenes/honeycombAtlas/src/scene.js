import {scene, solid, honeycomb, knob} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

// Compact, ideal vertices, ideal cell centers, then both ideal.
// Reversing a symbol takes the dual. Rows two and three line up by column.
const rows = [
    [[4, 3, 5], [5, 3, 4], [5, 3, 5], [3, 5, 3]],
    [[3, 3, 6], [4, 3, 6], [5, 3, 6], [3, 4, 4]],
    [[6, 3, 3], [6, 3, 4], [6, 3, 5], [4, 4, 3]],
    [[6, 3, 6], [4, 4, 4], [3, 6, 3]],
];

const cut = knob('cut', {
    label: 'Ball radius',
    min: 0.7,
    max: 0.94,
    value: 0.925,
    step: 0.005,
});
const edges = knob('edges', {
    label: 'Edge radius',
    min: 0.015,
    max: 0.15,
    value: 0.05,
    step: 0.005,
});

const colors = [
    [0.82, 0.69, 0.48],
    [0.08, 0.54, 0.54],
    [0.88, 0.29, 0.13],
    [0.52, 0.55, 0.84],
];
const objects = rows.flatMap((row, i) => row.map((symbol, j) => {
    const x = 2.04*(j - (row.length - 1)/2);
    return solid('net' + symbol.join(''), {
        at: [x, 2.04*(1.5 - i), 0],
        shape: honeycomb(symbol, {cut}).skeleton({edges}),
        rotate: {axis: [1, 2, 0], angle: 24},
        material: gloss({diffuse: colors[i], gloss: 0.06, roughness: 0.26}),
    });
}));

export default scene({
    objects,
    lights: [
        sphereLight({name: 'key', at: [-6, 10, 12], radius: 4, power: 11, color: [1, 0.94, 0.86]}),
        sphereLight({name: 'rim', at: [6, 8, -4], radius: 2.4, power: 6, color: [0.8, 0.9, 1]}),
    ],
    sky: {type: 'gradient', top: [0.09, 0.125, 0.18], bottom: [0.012, 0.018, 0.032]},
    march: {epsilon: 0.000028, maxSteps: 680},
});
