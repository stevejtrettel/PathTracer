import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface} from '../../../js/presets/index.js';

// Two interlocked perforated Möbius strips in subsurface wax, with translucent rims.
const sssScatter = knob('sssScatter', {
    label: 'Scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.769129,
});
const sssMeanFreePath = knob('sssMeanFreePath', {
    label: 'Mean Free Path',
    min: 0.001,
    max: 0.2,
    step: 0.001,
    value: 0.1114,
});

const brownAbsorb = [1 - 204/255, 1 - 142/255, 1 - 105/255];
const redAbsorb = [0.2, 1, 0.6];
const mix3 = (a, b, s1, s2) => [0, 1, 2].map(i => s1*a[i] + s2*b[i]);

const skyWall = [0.15*171/255, 0.15*203/255, 0.15*240/255];

export default scene({
    objects: [
        solid('mobius1', {
            at: [-5, 1.5, -2],
            shape: lib.mobiusBand({radius: 1, width: 0.4, thickness: 0.04, twists: 1, offset: 0}),
            materials: {
                band: subsurface({
                    absorb: mix3(brownAbsorb, redAbsorb, 22.5, 15),
                    ior: 1.5,
                    meanFreePath: sssMeanFreePath,
                    scatter: sssScatter,
                    roughness: 0.49,
                }),
                border: subsurface({
                    absorb: mix3(brownAbsorb, redAbsorb, 10, 2.5),
                    ior: 1.5,
                    meanFreePath: 0.05,
                    scatter: 0.16,
                    roughness: 0.09,
                }),
            },
        }),
        // An offset of 1 turns the second strip 90 degrees in cross-section and shifts
        // its cutouts by half a cell, so the pair nest together.
        solid('mobius2', {
            at: [-5, 1.5, -2],
            shape: lib.mobiusBand({radius: 1, width: 0.4, thickness: 0.04, twists: 1, offset: 1}),
            materials: {
                band: subsurface({
                    absorb: [20, 12, 6],
                    ior: 1.5,
                    meanFreePath: sssMeanFreePath,
                    scatter: sssScatter,
                    roughness: 0.49,
                }),
                border: subsurface({
                    absorb: [0.5, 0.3, 0.15],
                    ior: 1.5,
                    meanFreePath: 0.1,
                    scatter: 0.36,
                    roughness: 0.09,
                }),
            },
        }),
    ],
    lights: [
        sphereLight({at: [-7, 8, 2], radius: 1, color: [0.9, 0.9, 0.9], power: 100}),
    ],
    environment: room({
        center: [-5.75, 6.5, -5],
        half: [14.25, 7.5, 15],
        knobs: {
            roomLight: {value: 0.5},
            floorColor: {value: skyWall},
            wallColor: {value: skyWall},
            warmColor: {value: skyWall},
            coolColor: {value: skyWall},
        },
    }),
    march: {interior: 'march'},
});
