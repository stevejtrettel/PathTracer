// The same three unit balls and floor as scenes/threeBalls/src/scene.glsl.
import {scene, solid, lib, trace} from '../../../js/scenegen/index.js';
import {matte, metal, metals, glass} from '../../../js/presets/index.js';

export default scene({
    objects: [
        solid('matteBall', {
            at: [-2.25, 1, 0],
            shape: lib.ball({radius: 1}),
            material: matte({diffuse: [0.75, 0.09, 0.035]}),
        }),

        solid('metalBall', {
            at: [0, 1, -0.6],
            shape: lib.ball({radius: 1}),
            material: metal({specular: metals.gold, roughness: 0.04}),
        }),

        solid('glassBall', {
            at: [2.25, 1, 0],
            shape: lib.ball({radius: 1}),
            material: glass({ior: 1.5, absorb: [0.6, 0.08, 0.12]}),
        }),
    ],

    environment: trace.halfSpace('floor', {
        at: [0, 0, 0],
        normal: [0, 1, 0],
        material: matte({diffuse: [0.55, 0.52, 0.47]}),
    }),

    sky: {type: 'gradient', top: [0.94, 0.97, 1], bottom: [0.38, 0.29, 0.24]},
});
