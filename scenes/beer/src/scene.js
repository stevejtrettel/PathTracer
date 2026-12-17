import {scene, solid, lib, glsl, field} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, subsurface} from '../../../js/presets/index.js';

// A pint with a foamy head. The head has more scattering particles than the
// amber liquid below. One field controls their spacing, how much they turn
// the light and how rough the surface looks.

// The waterline in the pint's own frame, and the width of the foam around it.
const level = 2/1.3;
const thick = 0.4;

// The head is 1 at the waterline and fades to 0 away from it.
const foam = field(glsl`
    float foam(vec3 q){
        float h = abs((q.y - ${level})/${thick});
        return exp(-2.0*pow(h, 5.0));
    }
`);

export default scene({
    objects: [
        solid('beer', {
            at: [-1, 1.3, -2],
            shape: lib.filledPint({height: 2, base: 0.75, flare: 1.5, thickness: 0.01, level}),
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
        sphereLight({at: [-8, 3, 0], radius: 1, color: [0.9, 0.9, 0.9], power: 150}),
    ],
    environment: room({
        center: [-5.75, 6.5, -5],
        half: [14.25, 7.5, 15],
        knobs: {roomLight: {value: 0.5}},
    }),
});
