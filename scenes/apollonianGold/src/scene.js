import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, sphereLight, colorRamp} from '../../../js/presets/index.js';

const r2 = knob('r2', {label: 'Inversion radius squared', min: 0.95, max: 1.3, step: 0.005, value: 1.2});

// The orbit trap remembers how close the folds came to the y = 0 plane.
const enamel = gloss({
    diffuse: colorRamp(glsl`orbitTrapData.y`, {
        from: [0.012, 0.055, 0.075], to: [0.88, 0.46, 0.12], min: 0.012, max: 0.11,
    }),
    gloss: 0.21,
    roughness: 0.09,
});

export default scene({
    objects: [
        solid('packing', {
            shape: lib.apollonian({r2}),
            material: enamel,
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-3, 7, 4], radius: 2.5, power: 9, color: [1, 0.88, 0.68]}),
        sphereLight({name: 'rim', at: [7, 1, -2], radius: 2, power: 10, color: [0.52, 0.82, 1]}),
    ],

    sky: {type: 'gradient', top: [0.26, 0.33, 0.39], bottom: [0.018, 0.03, 0.055]},
    march: {epsilon: 0.0005},
});
