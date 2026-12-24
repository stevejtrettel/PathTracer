import {scene, solid, surface, lib, material, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const index = knob('ballIOR', {
    label: 'Solid index',
    min: 1,
    max: 1.8,
    value: 1.18,
});
const clear = material({transmit: 1, gloss: 0.024});
const ball = lib.ball({radius: 1});

// Only the solid encloses a medium. The sheet uses the surface on both faces.
export default scene({
    objects: [
        solid('ball', {
            at: [-1.1, 0, 0],
            shape: ball,
            material: clear.with({ior: index}),
        }),
        surface('bubble', {
            at: [1.1, 0, 0],
            shape: ball,
            front: clear,
            back: clear,
        }),
        solid('rod', {
            at: [0, -0.42, -1.25],
            shape: lib.capsule({a: [-3.5, 0, 0], b: [3.5, 0, 0], radius: 0.085}),
            material: gloss({diffuse: [0.92, 0.105, 0.025]}),
        }),
    ],
    environment: studio({floor: -1, color: [0.095, 0.16, 0.2]}),
});
