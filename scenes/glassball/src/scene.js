import {scene, solid, lib, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

// One glass ball in a room, lit by a single lamp. Absorption tints the glass.
export default scene({
    objects: [
        solid('ball', {
            at: [-1, 1.1, -1.2],
            shape: lib.ball({radius: 1.2}),
            material: glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`}),
        }),
    ],
    lights: [
        sphereLight({at: [-7, 4, 2], radius: 1.5}),
    ],
    environment: room({center: [-5.75, 6.5, -5], half: [14.25, 7.5, 15]}),
});
