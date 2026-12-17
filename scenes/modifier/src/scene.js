import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss} from '../../../js/presets/index.js';

// Two shapes changed with .modify(), which takes a new distance written in terms of
// the old distance d and the point q.
const bite = knob('bite', {
    label: 'Bore Softness',
    min: 0.02,
    max: 0.3,
    step: 0.005,
    value: 0.08,
});
const gap = knob('gap', {
    label: 'Halo Gap',
    min: 0.05,
    max: 0.6,
    step: 0.005,
    value: 0.35,
});

export default scene({
    objects: [
        // A smooth vertical bore through a sphere. The surface only recedes, so no
        // growth is declared.
        solid('drilled', {
            at: [-1.8, 1, 0],
            shape: lib.ball({radius: 1})
                .modify(glsl`smax(d, 0.45 - length(q.xz), ${bite})`),
            material: gloss({diffuse: [0.72, 0.34, 0.22], gloss: 0.06, roughness: 0.09}),
        }),
        // A gem with a detached skin 0.04 thick floating outside it. The skin can reach
        // 0.64 beyond the gem, the largest gap plus the skin, and grow declares that.
        solid('halo', {
            at: [1.9, 1.5, 0.4],
            shape: lib.gem({size: 1.3})
                .modify(glsl`min(d, abs(d - ${gap}) - 0.04)`, {grow: 0.64})
                // Keep the -z half, so the flat cut faces the camera and shows the
                // skin, the air gap and the gem.
                .subtract(lib.halfSpace({normal: [0, 0, -1]})),
            material: gloss({diffuse: [0.32, 0.42, 0.58], gloss: 0.08, roughness: 0.1225}),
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
