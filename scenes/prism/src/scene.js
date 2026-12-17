import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

// A colourless glass prism splitting white light into a spectrum on the floor.
// The colour comes from dispersion: the index of refraction varies with wavelength.
const ior = knob('ior', {
    label: 'Index of Refraction',
    min: 1,
    max: 2.5,
    step: 0.001,
    value: 1.52,
});
const lightPower = knob('lightPower', {
    label: 'Light Power',
    min: 0,
    max: 2500,
    step: 5,
    value: 320,
});

export default scene({
    objects: [
        // The tilt aims the fan of colour at the floor.
        solid('prism', {
            at: [0, 2, 0],
            rotate: {axis: [0, 0, 1], angle: 12},
            shape: lib.triangle({radius: 4, halfDepth: 2.5}),
            material: glass({absorb: glsl`vec3(0.0)`, ior}),
        }),
    ],
    lights: [
        // A small bright light behind the prism keeps the spectral bands crisp.
        sphereLight({at: [9, 4, -12], radius: 1.5, color: [1, 1, 1], power: lightPower}),
    ],
    // A dark room with a pale floor to catch the spectrum.
    environment: room({
        center: [0, 12, 1.5],
        half: [30, 14, 31.5],
        knobs: {
            roomLight: {value: 0},
            floorColor: {value: [0.55, 0.55, 0.55]},
            wallColor: {value: [0.012, 0.012, 0.012]},
            warmColor: {value: [0.012, 0.012, 0.012]},
            coolColor: {value: [0.012, 0.012, 0.012]},
        },
    }),
});
