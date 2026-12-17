import {scene, solid, lib, knob, varieties} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss} from '../../../js/presets/index.js';

// Kummer's quartic twice, from one formula. The chart is the surface in ordinary
// space, cut off by a ball because it runs to infinity. The cover is the whole
// projective surface on the 3-sphere, brought back by stereographic projection.

const kummerScale = knob('kummerScale', {
    label: 'Kummer Scale',
    min: 1/3,
    max: 1/0.3,
    step: 0.001,
    value: 1,
});
const shellIn = knob('shellIn', {
    label: 'Shell Inward',
    min: 0,
    max: 0.2,
    step: 0.001,
    value: 0.1,
});
const shellOut = knob('shellOut', {
    label: 'Shell Outward',
    min: 0,
    max: 0.2,
    step: 0.001,
    value: 0.04,
});

// Both objects share one material, so only the view differs.
const stone = gloss({diffuse: [0.72, 0.62, 0.48], gloss: 0.04, roughness: 0.16});

export default scene({
    objects: [
        solid('chart', {
            at: [-2.2, 1.9, -1.2],
            shape: varieties.kummer({view: 'affine'})
                .scale(kummerScale)
                .shell({inward: shellIn, outward: shellOut})
                .intersect(lib.ball({radius: 1.9}), {blend: 0.06}),
            material: stone,
        }),
        solid('cover', {
            at: [2.2, 1.9, -1.2],
            shape: varieties.kummer({view: 'stereo'})
                .scale(kummerScale)
                .shell({inward: shellIn, outward: shellOut})
                .intersect(lib.ball({radius: 1.9}), {blend: 0.06}),
            material: stone,
        }),
    ],
    lights: [
        sphereLight({
            name: 'lamp',
            at: [-4, 8.5, 5],
            radius: 1.4,
            color: [1, 0.95, 0.88],
            power: knob('lampPower', {
                label: 'Lamp Power',
                min: 0,
                max: 90,
                step: 0.5,
                value: 30,
            }),
        }),
    ],
    environment: room({
        center: [0, 6, 0],
        half: [10, 6, 10],
        knobs: {roomLight: {max: 3, value: 1}},
    }),
});
