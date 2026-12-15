// Four materials under high dynamic range lighting from generated windows.
import {scene, solid, lib, absorbFor} from '../../../js/scenegen/index.js';
import {windowRoom, matte, glass, metal, metals} from '../../../js/presets/index.js';

export default scene({
    objects: [

        solid('chromeBall', {
            at:       [-3.3, 1.0, 0.0],
            shape:    lib.ball({radius: 1.0}),
            material: metal({specular: metals.chrome, roughness: 0.0004}),
        }),

        solid('glassBall', {
            at:       [-1.1, 1.0, 0.0],
            shape:    lib.ball({radius: 1.0}),
            material: glass({absorb: absorbFor([0.94, 0.97, 0.98], 2.0), ior: 1.5}),
        }),

        solid('goldBall', {
            at:       [1.1, 1.0, 0.0],
            shape:    lib.ball({radius: 1.0}),
            material: metal({specular: metals.gold, roughness: 0.0625}),
        }),

        solid('matteBall', {
            at:       [3.3, 1.0, 0.0],
            shape:    lib.ball({radius: 1.0}),
            material: matte({diffuse: [0.8, 0.8, 0.8]}),
        }),
    ],

    ...windowRoom({
        table: matte({diffuse: [0.45, 0.45, 0.45]}),
        size: 1.6,
    }),
});
