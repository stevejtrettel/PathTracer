import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, rakingLight} from '../../../js/presets/index.js';

const frequency = knob('frequency', {label: 'Frequency', min: 0, max: 12, value: 7});

// q.x runs across the plate.
const band = glsl`sin(${frequency} * q.x) > 0.0`;
const roughness = glsl`${band} ? 0.005 : 0.48`;

export default scene({
    objects: [
        solid('sample', {
            at: [0, 0.22, 0],
            shape: lib.box({halfSize: [2.25, 0.18, 1.55]}).round(0.04),
            material: metal({specular: metals.copper, roughness}),
        }),
    ],
    environment: rakingLight(),
});
