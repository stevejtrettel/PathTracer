import {scene, solid, lib, material, knob} from '../../../js/scenegen/index.js';
import {studio} from '../../../js/presets/index.js';

const shine = knob('shine', {label: 'Gloss', min: 0, max: 1, value: 0.32});

// A dark blue pigment with a warm reflection.
const finish = material({
    diffuse: [0.015, 0.055, 0.21],
    specular: [1, 0.62, 0.25],
    gloss: shine,
    roughness: 0.16,
});

export default scene({
    objects: [
        solid('sample', {
            at: [0, 0.75, 0],
            shape: lib.capsule({a: [-0.9, 0, 0], b: [0.9, 0, 0], radius: 0.75}),
            material: finish,
        }),
    ],
    environment: studio(),
});
