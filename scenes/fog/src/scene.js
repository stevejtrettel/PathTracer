import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, fog, glass} from '../../../js/presets/index.js';

const fogMeanFreePath = knob('fogMeanFreePath', {
    label: 'Fog mean free path',
    min: 2,
    max: 40,
    step: 0.5,
    value: 8,
});

// Open air as a scattering medium. The fog softens the lamp into a haze,
// seen against the hard edge of a clear glass ball.
export default scene({
    objects: [
        solid('ball', {
            at: [-1, 1.1, -1.2],
            shape: lib.ball({radius: 1.2}),
            material: glass({absorb: glsl`0.1*vec3(0.3, 0.05, 0.2)`, ior: 1.5}),
        }),
    ],
    lights: [
        sphereLight({at: [-7, 4, 2], radius: 1.5, color: [0.9, 0.9, 0.9], power: 100}),
    ],
    environment: room({center: [-5.75, 6.5, -5], half: [14.25, 7.5, 15]}),
    ambient: fog({meanFreePath: fogMeanFreePath, scatter: 0.49}),
});
