import {scene, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
import {gloss, matte, quadLight} from '../../../js/presets/index.js';

const warm = knob('warmPower', {
    label: 'Warm panel',
    max: 12,
    value: 7,
});
const cool = knob('coolPower', {
    label: 'Cool panel',
    max: 12,
    value: 6,
});
const white = gloss({diffuse: [0.72, 0.72, 0.72], roughness: 0.13});

export default scene({
    objects: [
        solid('ring', {
            at: [-0.57, 1.07, 0],
            material: white,
            shape: lib.torus({ringRadius: 0.8, tubeRadius: 0.27}).rotate([0, 1, 0], -28),
        }),
        solid('ball', {
            at: [1, 0.68, 0.42],
            shape: lib.ball({radius: 0.68}),
            material: white,
        }),
    ],
    lights: [
        quadLight({
            name: 'warmPanel',
            at: [-4, 3, 1],
            u: [0, 2, 0],
            v: [0, 0, 0.63],
            power: warm,
            color: [1, 0.26, 0.06],
        }),
        quadLight({
            name: 'coolPanel',
            at: [4, 3, -1],
            u: [0, 2, 0],
            v: [0, 0, 0.63],
            power: cool,
            color: [0.06, 0.47, 1],
        }),
    ],
    environment: trace.halfSpace('floor', {
        normal: [0, 1, 0],
        material: matte({diffuse: [0.24, 0.24, 0.24]}),
    }),
    sky: {type: 'solid', color: [0.045, 0.05, 0.07]},
});
