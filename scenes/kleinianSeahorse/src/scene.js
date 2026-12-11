//=====================================================================
// KLEINIAN SEAHORSE — Jos Leys & Knighty's seahorse Kleinian limit set,
// coloured by its orbit trap in a warm enclosed room.
//
// Uses the `kleinianSeahorse` box preset (js/presets/fractals.js) with
// the original slice offset [-0.86, 1.16, 1.76] and a warm cosine palette
// (red -> orange -> yellow -> muted sage).
//=====================================================================

import {scene, object, glsl, knob} from '../../../js/scenegen/index.js';
import {room, kleinianSeahorse, gloss} from '../../../js/presets/index.js';


const detail = knob('detail', {label: 'Detail (iterations)', type: 'int', min: 20, max: 80, step: 1, value: 70});

const warmWall = [0.55, 0.42, 0.30];


export default scene({
    glsl: [glsl`
        vec3 ksh_pal(float t, vec3 a, vec3 b, vec3 c, vec3 d){
            return a + b*cos(6.28318*(c*t + d));
        }
        vec3 ksh_spectrum(float n){
            return ksh_pal(n, vec3(0.5, 0.48, 0.30), vec3(0.45, 0.36, 0.10), vec3(1.0), vec3(0.0, 0.17, 0.0));
        }
    `],

    objects: [
        object('klein', {
            at:       [0.0, 0.0, 0.0],
            shape:    kleinianSeahorse({kleinR: 1.89, kleinI: 0.1, iterations: detail, offset: [-0.86, 1.16, 1.76]}),
            material: gloss({diffuse: glsl`ksh_spectrum(clamp(orbitTrapData.y*2.0, 0.0, 1.0))`, gloss: 0.15, roughness: 0.01}),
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
