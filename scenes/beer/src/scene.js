//=====================================================================
// BEER — a pint with a foamy head.
//
// The head has more scattering particles than the amber liquid below.
// One field controls their spacing, how much they turn the light and
// how rough the surface looks.

import {scene, solid, lib, glsl, field} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, subsurface} from '../../../js/presets/index.js';


const level = 2.0/1.3;   //waterline in the pint's own frame (pint height / 1.3)
const thick = 0.4;       //foam falloff width around the waterline

//the head: 1 at the surface, fading to 0 below. Drives the medium AND the froth.
const foam = field(glsl`
    float foam(vec3 q){
        float h = abs((q.y - ${level})/${thick});
        return exp(-2.0*pow(h, 5.0));
    }
`);


export default scene({
    objects: [

        solid('beer', {
            at:    [-1.0, 1.3, -2.0],
            shape: lib.filledPint({height: 2.0, base: 0.75, flare: 1.5, thickness: 0.01, level}),
            materials: {
                glass: glass({absorb: glsl`0.2*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),

                liquid: subsurface({
                    absorb: glsl`2.5*vec3(0.03, 0.15, 0.9)`,
                    ior: 1.2,
                    meanFreePath: glsl`mix(0.1, 0.02, ${foam}(q))`,
                    scatter: glsl`${foam}(q)`,
                    roughness: glsl`0.36*${foam}(q)`,
                }),
            },
        }),
    ],

    lights: [
        sphereLight({at: [-8.0, 3.0, 0.0], radius: 1.0, color: [0.9, 0.9, 0.9], power: 150}),
    ],

    environment: room({center: [-5.75, 6.5, -5.0], half: [14.25, 7.5, 15.0], knobs: {roomLight: {value: 0.5}}}),
});
