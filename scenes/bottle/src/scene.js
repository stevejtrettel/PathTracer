import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface} from '../../../js/presets/index.js';

// A glass bottle with a scattering interior. Light entering the wall diffuses
// through the glass, and the smooth surface keeps it looking polished.

const sssScatter = knob('sssScatter', {
    label: 'Scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.5329,
});
const sssMeanFreePath = knob('sssMeanFreePath', {
    label: 'Mean Free Path',
    min: 0.001,
    max: 1,
    step: 0.001,
    value: 0.42,
});

export default scene({
    objects: [
        solid('bottle', {
            at: [1, 0.48, 2],
            shape: lib.bottle({
                baseRadius: 1.25,
                baseHeight: 1.5,
                neckRadius: 0.3,
                neckHeight: 1,
                thickness: 0.1,
                rounded: 0.1,
                smoothJoin: 0.3,
                bump: 1,
            }),
            // Absorption is strongest in green, so the glass reads magenta.
            material: subsurface({
                absorb: glsl`1.5*vec3(0.25, 0.65, 0.4)`,
                ior: 1.5,
                meanFreePath: sssMeanFreePath,
                scatter: sssScatter,
                roughness: 0,
            }),
        }),
    ],
    lights: [
        sphereLight({at: [-6, 3, 0], radius: 1, color: [0.9, 0.9, 0.9], power: 150}),
    ],
    environment: room({
        center: [-5.75, 6.5, -2.25],
        half: [14.25, 7.5, 17.75],
        knobs: {roomLight: {value: 0.5}},
    }),
    march: {interior: 'march'},
});
