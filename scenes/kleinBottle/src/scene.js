import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

// A hollow glass Klein bottle. Thin the wall to see where the surface passes through itself.
const bottleSize = knob('bottleSize', {
    label: 'Bottle Size',
    min: 0.2,
    max: 1.6,
    step: 0.01,
    value: 0.9,
});
const wallThick = knob('wallThick', {
    label: 'Wall Thickness',
    min: 0.01,
    max: 0.2,
    step: 0.005,
    value: 0.05,
});

export default scene({
    objects: [
        solid('klein', {
            // The bottle sits off its own origin. This offset centers it in the frame.
            at: [-1.4, 3, 0],
            // Turn the handle toward the camera. Straight on, the bottle reads as a plain vase.
            rotate: {axis: [0, 1, 0], angle: 60},
            shape: lib.kleinBottle({size: bottleSize, thickness: wallThick}),
            material: glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),
        }),
    ],
    lights: [
        // A low light from the left, level with the bottle, picks out the edges of the glass.
        sphereLight({name: 'key', at: [-12, 4, 2], radius: 1.5, power: 200}),
    ],
    environment: room({center: [0, 10, 0], half: [14, 10, 22]}),
});
