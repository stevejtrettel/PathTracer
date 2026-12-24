import {scene, solid, lib, knob, glsl, material} from '../../../js/scenegen/index.js';
import {studio} from '../../../js/presets/index.js';

const frequency = knob('frequency', {
    label: 'Frequency',
    min: 1,
    max: 24,
    value: 1,
});

// q.x runs along the capsule. The wave ranges from zero to one.
const wave = glsl`0.5 + 0.5 * sin(${frequency} * q.x)`;
const color = glsl`mix(vec3(0.01, 0.07, 0.28), vec3(0.04, 0.82, 0.59), ${wave})`;

export default scene({
    objects: [
        solid('sample', {
            at: [0, 0.75, 0],
            shape: lib.capsule({a: [-0.9, 0, 0], b: [0.9, 0, 0], radius: 0.75}),
            material: material({diffuse: color, gloss: 0.09, roughness: 0.12}),
        }),
    ],
    environment: studio(),
});
