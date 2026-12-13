// The January 2024 gyroid from 96fafd7 on variableMat.
import {scene, solid, lib, varieties, glsl, choose} from '../../../js/scenegen/index.js';
import {subsurface, matte, light, sphereLight} from '../../../js/presets/index.js';

// The original pigment depends on the direction from the world origin.
// Evaluate it at entry and keep absorption nonnegative in every channel.
const pigment = glsl`
    vec3 pastelAbsorption(vec3 p){
        vec3 dir = normalize(p);
        vec3 base = vec3(0.2, 0.5, 0.8);
        vec3 color = base * (0.5 + 0.5*abs(dir)) + 0.35*sin(5.*dir);
        return 0.85 * max(color, vec3(0.));
    }
`;

export default scene({
    glsl: [pigment],
    objects: [
        solid('gyroid', {
            at: [-2, 1.8, 0],
            shape: varieties.gyroid().scale(1/2.75)
                .shell({inward: 0.075, outward: 0.025})
                .intersect(lib.ball({radius: 3.1415}), {blend: 0.075}),
            material: subsurface({
                absorb: glsl`pastelAbsorption(p)`,
                ior: 1.4,
                meanFreePath: 0.065,
                scatter: 0.64,
                roughness: 0.49,
            }),
        }),
    ],

    lights: [
        sphereLight({name: 'right', at: [5, 0.5, 12], radius: 1.4, power: 10, color: [1, 1, 1]}),
        sphereLight({name: 'left', at: [-10, 3, 14], radius: 1.8, power: 42, color: [1, 1, 1]}),
    ],

    // Here the entire left wall is a soft light.
    environment: solid('room', {
        at: [-5, 6.325, 9],
        shape: lib.room({halfSize: [15, 7.675, 21]}),
        material: choose(
            [glsl`faceData == ROOM_LEFT`, light({emit: [2.5, 2.5, 2.5]})],
            [glsl`faceData == ROOM_CEILING`, matte({diffuse: [1, 1, 1]})],
            [glsl`faceData == ROOM_FLOOR`, matte({diffuse: [0.095, 0.095, 0.095]})],
            [glsl`faceData == ROOM_BACK`, matte({diffuse: [1, 0.9, 0.7]})],
            matte({diffuse: [0.10, 0.10, 0.12]}),
        ),
    }),
    march: {epsilon: 0.0005},
});
