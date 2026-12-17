import {scene, solid, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, kleinianStandardBox, gloss, cosinePalette} from '../../../js/presets/index.js';

// A Kleinian limit set. The two generator knobs sweep it through its parameter space.
const kleinR = knob('kleinR', {
    label: 'Klein R',
    min: 1.4,
    max: 2.2,
    step: 0.001,
    value: 1.8,
});
const kleinI = knob('kleinI', {
    label: 'Klein I',
    min: 0,
    max: 2,
    step: 0.001,
    value: 1.8,
});
const detail = knob('detail', {
    label: 'Detail (iterations)',
    type: 'int',
    min: 10,
    max: 22,
    step: 1,
    value: 17,
});

// Color the surface by its orbit trap.
const palette = cosinePalette(glsl`clamp(0.5 + 0.5*orbitTrapData.y, 0.0, 1.0)`);

export default scene({
    objects: [
        solid('klein', {
            at: [0, 0, 0],
            shape: kleinianStandardBox({kleinR, kleinI, iterations: detail, offset: [0.9, 0.8, 0]}),
            material: gloss({diffuse: palette, gloss: 0.15, roughness: 0.01}),
        }),
    ],
    lights: [
        sphereLight({at: [6, 6, -4], radius: 0.9, color: [1, 0.92, 0.8], power: 26}),
    ],
    sky: {type: 'gradient', top: [0.42, 0.46, 0.55], bottom: [0.06, 0.04, 0.03]},
});
