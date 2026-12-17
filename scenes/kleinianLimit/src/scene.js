import {scene, solid, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, subsurface, kleinianSeahorse} from '../../../js/presets/index.js';

// The seahorse limit set in translucent Klein blue.
const kleinR = knob('kleinR', {
    label: 'Klein R',
    min: 1.4,
    max: 2.2,
    step: 0.001,
    value: 1.89,
});
const kleinI = knob('kleinI', {
    label: 'Klein I',
    min: 0,
    max: 2,
    step: 0.001,
    value: 0.1,
});
const detail = knob('detail', {
    label: 'Detail (iterations)',
    type: 'int',
    min: 10,
    max: 80,
    step: 1,
    value: 50,
});
const sssMeanFreePath = knob('sssMeanFreePath', {
    label: 'Mean Free Path',
    min: 0.001,
    max: 0.5,
    step: 0.0005,
    value: 0.2785,
});
const sssScatter = knob('sssScatter', {
    label: 'Scatter',
    min: 0,
    max: 1,
    step: 0.001,
    value: 0.769129,
});

export default scene({
    objects: [
        solid('klein', {
            at: [0, 0, -3],
            shape: kleinianSeahorse({kleinR, kleinI, iterations: detail, offset: [0, 0, 0]}),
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
        sphereLight({at: [-7, 8, 2], radius: 1, color: [0.9, 0.9, 0.9], power: 100}),
    ],
    environment: room({center: [-5.75, 6.5, -5], half: [14.25, 7.5, 15]}),
    march: {interior: 'march'},
});
