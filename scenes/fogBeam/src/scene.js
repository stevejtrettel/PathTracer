import {scene, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
import {matte, sphereLight, fog} from '../../../js/presets/index.js';

const distance = knob('pathLength', {label: 'Mean free path', min: 3, max: 80, value: 12});
const wall = lib.box({halfSize: [0.08, 6, 6]});
const window = lib.box({halfSize: [0.2, 0.3, 0.42]});

export default scene({
    objects: [
        solid('wall', {
            at: [-2, 2, 0],
            shape: wall.subtract(window),
            material: matte({diffuse: [0.08, 0.1, 0.14]}),
        }),
    ],
    lights: [sphereLight({at: [-5, 4, 0], radius: 0.85, power: 240, color: [1, 0.69, 0.36]})],
    environment: trace.halfSpace('floor', {
        normal: [0, 1, 0],
        material: matte({diffuse: [0.36, 0.4, 0.5]}),
    }),
    ambient: fog({meanFreePath: distance, scatter: 0.52}),
});
