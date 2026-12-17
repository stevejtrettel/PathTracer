import {scene, solid, glsl, knob} from '../../../js/scenegen/index.js';
import {room, kleinianSeahorse, gloss, cosinePalette} from '../../../js/presets/index.js';

// The seahorse Kleinian limit set of Jos Leys and Knighty, colored by its orbit trap
// in a warm enclosed room.
const detail = knob('detail', {
    label: 'Detail (iterations)',
    type: 'int',
    min: 20,
    max: 80,
    step: 1,
    value: 70,
});

const warmWall = [0.55, 0.42, 0.3];

// A warm palette that runs from red through orange and yellow to a muted sage.
const spectrum = cosinePalette(glsl`clamp(orbitTrapData.y*2.0, 0.0, 1.0)`, {
    base: [0.5, 0.48, 0.3],
    amplitude: [0.45, 0.36, 0.1],
    phase: [0, 0.17, 0],
});

export default scene({
    objects: [
        solid('klein', {
            at: [0, 0, 0],
            shape: kleinianSeahorse({
                kleinR: 1.89,
                kleinI: 0.1,
                iterations: detail,
                offset: [-0.86, 1.16, 1.76],
            }),
            material: gloss({diffuse: spectrum, gloss: 0.15, roughness: 0.01}),
        }),
    ],
    environment: room({
        center: [0, 0, -2],
        half: [7, 6, 7],
        knobs: {
            roomLight: {max: 40, value: 6},
            floorColor: {value: warmWall},
            wallColor: {value: warmWall},
            warmColor: {value: warmWall},
            coolColor: {value: warmWall},
        },
    }),
});
