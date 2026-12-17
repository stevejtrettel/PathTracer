import {scene, solid, lib, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

// A liquor bottle with gin in it. The filled bottle gives the glass and the
// liquid as two regions of one object. The glass is listed first, so it sets
// the finish of the wall they share.
export default scene({
    objects: [
        solid('bottle', {
            at: [1, 0.48, 2],
            // The liquid fills the cavity to 60% of the height of the base.
            shape: lib.filledBottle({
                baseRadius: 1.25,
                baseHeight: 1.5,
                neckRadius: 0.3,
                neckHeight: 1,
                thickness: 0.1,
                rounded: 0.1,
                smoothJoin: 0.3,
                bump: 1,
                fill: 0.6,
            }),
            materials: {
                glass: glass({absorb: glsl`0.5*vec3(0.3, 0.05, 0.08)`, ior: 1.5}),
                liquid: glass({absorb: glsl`vec3(0.1, 0.05, 0.0)`, ior: 1.3}),
            },
        }),
    ],
    lights: [
        sphereLight({at: [-6, 3, 0], radius: 1, color: [0.9, 0.9, 0.9], power: 150}),
    ],
    environment: room({
        center: [-5.75, 6.5, -5],
        half: [14.25, 7.5, 15],
        knobs: {roomLight: {value: 0.5}},
    }),
});
