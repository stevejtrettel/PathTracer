import {scene, surface, lib, trace, varieties, knob} from '../../../js/scenegen/index.js';
import {concrete, sphereLight, metal} from '../../../js/presets/index.js';

// Fourier approximation. Illuminate the junction through adjoining passages.
const level = knob('level', {
    label: 'Level',
    min: -0.65,
    max: 0.3,
    value: 0,
});
const stone = concrete({scale: 0.65, pores: 0.1, aggregate: 0.14, roughness: 0.38});
const cell = 2*Math.PI;

export default scene({
    objects: [
        surface('schwarzP', {
            shape: varieties.schwarzP({level}),
            clip: lib.box({halfSize: [5.5*cell, 5.5*cell, 5.5*cell]}),
            front: stone,
            back: stone,
        }),
    ],
    environment: trace.halfSpace('floor', {
        at: [0, -0.72, 0], normal: [0, 1, 0],
        material: metal({specular: [0.48, 0.58, 0.67], roughness: 0.042}),
    }),
    lights: [
        sphereLight({name: 'sun', at: [-cell, 4.6, 0], radius: 1.12,
            power: 32, color: [1, 0.37, 0.1]}),
        sphereLight({name: 'sky', at: [0, 4.75, -cell], radius: 1.08,
            power: 34, color: [0.19, 0.49, 1]}),
        sphereLight({name: 'ceiling', at: [0, cell, 1.05], radius: 1.22,
            power: 6, color: [1, 0.86, 0.66]}),
        sphereLight({name: 'far', at: [0, 4.9, -2*cell], radius: 1.3,
            power: 32, color: [1, 0.59, 0.25]}),
        sphereLight({name: 'west', at: [-2*cell, 4.2, 0], radius: 1.16,
            power: 29, color: [1, 0.82, 0.54]}),
        sphereLight({name: 'entrance', at: [0, 5, cell], radius: 1.2,
            power: 7, color: [0.47, 0.7, 1]}),
    ],
    sky: {type: 'gradient', top: [0.95, 1.12, 1.53], bottom: [0.036, 0.042, 0.06]},
    march: {epsilon: 0.00014, maxSteps: 1000},
});
