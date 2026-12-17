import {scene, solid, lib, varieties, knob, absorbFor} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

const gyroidScale = knob('gyroidScale', {
    label: 'Gyroid Scale',
    min: 1/6,
    max: 1,
    step: 0.001,
    value: 0.3125,
});
const thickness = knob('thickness', {
    label: 'Wall half-width',
    min: 0.01,
    max: 0.25,
    step: 0.001,
    value: 0.18,
});
const ior = knob('ior', {
    label: 'IOR',
    min: 1,
    max: 2.2,
    step: 0.01,
    value: 1.5,
});

// A glass shell around the level-set approximation to the gyroid,
// sin x cos y + sin y cos z + sin z cos x = 0, clipped to a rounded cube.
export default scene({
    objects: [
        solid('gyroid', {
            at: [0, 1.75, 0],
            shape: varieties.gyroid()
                .scale(gyroidScale)
                .shell(thickness)
                .intersect(lib.box({halfSize: [1.5, 1.5, 1.5]}).round(0.08), {blend: 0.06}),
            material: glass({absorb: absorbFor([0.82, 0.94, 0.92], 1.5), ior}),
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-7, 9, 5], radius: 1.4, color: [1, 0.96, 0.90], power: 180}),
    ],
    environment: room({
        center: [0, 6.5, -2],
        half: [14, 6.5, 16],
        knobs: {roomLight: {value: 0.4}},
    }),
});
