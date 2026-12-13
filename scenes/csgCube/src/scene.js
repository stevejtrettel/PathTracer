import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {matte} from '../../../js/presets/index.js';

// The sphere reaches the faces at 1, the edges at sqrt(2) and the corners at sqrt(3).
const radius = knob('cutRadius', {
    label: 'Sphere radius', min: 0.9, max: 1.6, step: 0.01, value: 1.28,
});

const cube = lib.box({halfSize: [1, 1, 1]});
const sphere = lib.ball({radius});

export default scene({
    objects: [
        solid('frame', {
            at: [0, 1, 0],
            shape: cube.subtract(sphere),
            material: matte({diffuse: [0.045, 0.36, 0.38]}),
        }),
    ],

    environment: solid('floor', {
        at: [0, 0, 0],
        shape: lib.halfSpace({normal: [0, 1, 0]}),
        material: matte({diffuse: [0.55, 0.52, 0.47]}),
    }),

    sky: {type: 'image', src: '/assets/monkstown_castle_2k.hdr'},
});
