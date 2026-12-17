import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss} from '../../../js/presets/index.js';

const morph = knob('morph', {
    label: 'Morph (inversion r²)',
    min: 0.9,
    max: 1.3,
    step: 0.001,
    value: 1.2,
});

export default scene({
    glsl: [glsl`
        // Folds close to y = 0 leave white streaks. Keep them brightest
        // where the orbit also came close to the origin (trap.w = min r²).
        vec3 trapColor(vec4 trap){
            float red = min(3.5*trap.y, 1.0);
            float r2 = min(trap.w, 1.0);
            vec3 base = mix(vec3(1.0), vec3(0.4, 0, 0), red);
            return max(base - r2*r2*vec3(0, 1, 1), 0.0);
        }
    `],
    objects: [
        solid('gasket', {
            shape: lib.apollonian({r2: morph}),
            material: gloss({diffuse: glsl`trapColor(orbitTrapData)`, gloss: 0.15, roughness: 0.01}),
        }),
    ],
    lights: [
        sphereLight({at: [-3.4, 0.56, -2], radius: 0.6, color: [1, 0.9, 0.7], power: 24}),
    ],
    sky: {type: 'gradient', top: [0.35, 0.45, 0.58], bottom: [0.04, 0.05, 0.09]},
});
