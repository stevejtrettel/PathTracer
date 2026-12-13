//=====================================================================
// KLEINIAN SEAHORSE — Jos Leys & Knighty's seahorse Kleinian limit set,
// coloured by its orbit trap in a warm enclosed room.
//
// Uses the `kleinianSeahorse` box preset (js/presets/fractals.js) with
// the original slice offset [-0.86, 1.16, 1.76] and a warm cosine palette
// (red -> orange -> yellow -> muted sage).
//=====================================================================

import {scene, solid, glsl, knob} from '../../../js/scenegen/index.js';
import {room, kleinianSeahorse, gloss, cosinePalette} from '../../../js/presets/index.js';


const detail = knob('detail', {label: 'Detail (iterations)', type: 'int', min: 20, max: 80, step: 1, value: 70});

const warmWall = [0.55, 0.42, 0.30];


const spectrum = cosinePalette(glsl`clamp(orbitTrapData.y*2.0, 0.0, 1.0)`, {
    base: [0.5, 0.48, 0.30], amplitude: [0.45, 0.36, 0.10], phase: [0, 0.17, 0],
});

export default scene({
    objects: [
        solid('klein', {
            at:       [0.0, 0.0, 0.0],
            shape:    kleinianSeahorse({kleinR: 1.89, kleinI: 0.1, iterations: detail, offset: [-0.86, 1.16, 1.76]}),
            material: gloss({diffuse: spectrum, gloss: 0.15, roughness: 0.01}),
        }),
    ],

    environment: room({
        center: [0.0, 0.0, -2.0], half: [7.0, 6.0, 7.0],
        knobs: {
            roomLight:  {max: 40, value: 6.0},
            floorColor: {value: warmWall},
            wallColor:  {value: warmWall},
            warmColor:  {value: warmWall},
            coolColor:  {value: warmWall},
        },
    }),
});
