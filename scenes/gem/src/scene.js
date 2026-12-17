import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

const ior = knob('ior', {
    label: 'Index of Refraction',
    min: 1,
    max: 2.6,
    step: 0.001,
    value: 2.42,
});
const gemTilt = knob('gemTilt', {
    label: 'Gem Tilt',
    min: -90,
    max: 90,
    step: 1,
    value: 12,
});
const lightPower = knob('lightPower', {
    label: 'Light Power',
    min: 0,
    max: 6000,
    step: 5,
    value: 400,
});

// A colourless brilliant-cut stone at the index of diamond. Two small bright
// lights and a dark room let dispersion throw coloured caustics on the pale floor.
export default scene({
    objects: [
        // Tilted so the camera sees crown and pavilion facets at once.
        solid('stone', {
            at: [0, 2.3, 0],
            rotate: {axis: [0, 0, 1], angle: gemTilt},
            shape: lib.gem({size: 2}),
            material: glass({absorb: glsl`vec3(0.0)`, ior}),
        }),
    ],
    lights: [
        sphereLight({
            name: 'keyLight',
            at: [6, 10, -7],
            radius: 0.7,
            color: [1, 1, 1],
            power: lightPower,
        }),
        sphereLight({
            name: 'rimLight',
            at: [-8, 6, 4],
            radius: 0.5,
            color: [1, 1, 1],
            power: glsl`0.4*${lightPower}`,
        }),
    ],
    environment: room({
        center: [0, 11, 0],
        half: [16, 11, 16],
        knobs: {
            roomLight: {value: 0},
            floorColor: {value: [0.55, 0.55, 0.55]},
            wallColor: {value: [0.012, 0.012, 0.012]},
            warmColor: {value: [0.012, 0.012, 0.012]},
            coolColor: {value: [0.012, 0.012, 0.012]},
        },
    }),
});
