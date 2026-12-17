// Klein blue. The original seahorse (0781877) in the saved portrait
// composition (f5cedb6).
import {scene, solid, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface, kleinianSeahorse} from '../../../js/presets/index.js';

const kleinR = knob('kleinR', {label: 'Klein R',             min: 1.4, max: 2.2, step: 0.001, value: 1.89});
const kleinI = knob('kleinI', {label: 'Klein I',             min: 0.0, max: 2.0, step: 0.001, value: 0.1});
const detail = knob('detail', {label: 'Detail (iterations)', type: 'int', min: 10, max: 80, step: 1, value: 50});

// The original controls used 0.5 * density for flight length and
// squared the scatter and surface roughness before mixing directions.
const sssMeanFreePath = knob('sssMeanFreePath', {label: 'Mean Free Path', min: 0.001, max: 0.5, step: 0.0005, value: 0.2785});
const sssScatter = knob('sssScatter', {label: 'Scatter', min: 0,    max: 1, step: 0.001, value: 0.769129});

export default scene({
    march: {interior: 'march'},
    objects: [

        solid('klein', {
            at:    [0.0, 0.0, -3.0],
            shape: kleinianSeahorse({kleinR, kleinI, iterations: detail, offset: [0.0, 0.0, 0.0]}),
            material: subsurface({
                absorb: [2.8, 1.75, 0.35],
                ior: 1.5,
                meanFreePath: sssMeanFreePath,
                scatter: sssScatter,
                roughness: 0.0016,
            }),
        }),
    ],

    lights: [
        sphereLight({at: [-7.0, 8.0, 2.0], radius: 1.0, color: [0.9, 0.9, 0.9], power: 100}),
    ],

    //the legacy room: y -1..14, x -20..8.5, z -20..10, slate walls, lit ceiling
    environment: room({center: [-5.75, 6.5, -5.0], half: [14.25, 7.5, 15.0]}),
});
