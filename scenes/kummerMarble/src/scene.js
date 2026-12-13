import {scene, surface, solid, lib, varieties} from '../../../js/scenegen/index.js';
import {metal, metals, glass, matte, sphereLight} from '../../../js/presets/index.js';

const gold = metal({specular: metals.gold, roughness: 0.12});

export default scene({
    objects: [
        // The sheet comes first so both sides meet the enclosing glass.
        surface('kummer', {
            shape: varieties.kummer({view: 'affine'}).scale(1/1.8),
            clip: lib.ball({radius: 1.09}),
            front: gold,
            back: gold,
        }),

        solid('marble', {
            shape: lib.ball({radius: 2}),
            material: glass({ior: 1.5, absorb: [0, 0, 0]}),
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-5, 6, 2], radius: 1.8, power: 9}),
        sphereLight({name: 'rim', at: [5, 2, -5], radius: 1.1, power: 12, color: [1, 0.82, 0.57]}),
    ],

    environment: solid('floor', {
        at: [0, -2, 0],
        shape: lib.halfSpace({normal: [0, 1, 0]}),
        material: matte({diffuse: [0.023, 0.052, 0.065]}),
    }),

    sky: {type: 'gradient', top: [0.93, 0.97, 1], bottom: [0.025, 0.06, 0.10]},
    march: {epsilon: 0.0002},
});
