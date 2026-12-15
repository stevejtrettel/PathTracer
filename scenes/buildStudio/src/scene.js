import {scene, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
import {
    metal,
    metals,
    gloss,
    matte,
    sphereLight,
    quadLight,
} from '../../../js/presets/index.js';

const key = knob('keyPower', {
    label: 'Key',
    max: 16,
    value: 8,
});
const fill = knob('fillPower', {
    label: 'Fill',
    max: 10,
    value: 2,
});
const rim = knob('rimPower', {
    label: 'Rim',
    max: 16,
    value: 10,
});

export default scene({
    objects: [
        solid('brass', {
            at: [-0.72, 1, 0],
            shape: lib.torus({ringRadius: 0.74, tubeRadius: 0.26}),
            material: metal({specular: metals.brass, roughness: 0.11}),
        }),
        solid('jade', {
            at: [1.02, 0.66, 0.3],
            shape: lib.ball({radius: 0.66}),
            material: gloss({diffuse: [0.025, 0.32, 0.28], roughness: 0.14}),
        }),
    ],

    // A cove curves up from the floor into the walls with no visible seam.
    environment: trace.cove('backdrop', {
        at: [0, 6, 3],
        halfSize: [10, 6, 11],
        radius: 3,
        material: matte({diffuse: [0.075, 0.1, 0.14]}),
    }),
    lights: [
        // A warm key casts the main shadow.
        sphereLight({
            name: 'mainLamp',
            at: [-4, 6, 3],
            radius: 2,
            color: [1, 0.89, 0.76],
            power: key,
        }),
        // A broad fill lifts the dark side of the subject.
        quadLight({
            name: 'softbox',
            at: [5, 3, 3],
            u: [0, 2.6, 0],
            v: [0, 0, 1.5],
            power: fill,
        }),
        // A cool rim separates the far edge from the backdrop.
        sphereLight({
            name: 'backLamp',
            at: [3, 5, -4],
            radius: 1.4,
            color: [0.6, 0.8, 1],
            power: rim,
        }),
    ],
});
