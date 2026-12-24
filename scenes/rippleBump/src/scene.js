import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, rakingLight} from '../../../js/presets/index.js';

const frequency = knob('frequency', {label: 'Frequency', min: 0, max: 12, value: 7});

// The slope along z varies across the plate, bending the reflected strip.
const wave = glsl`q.z * sin(${frequency} * q.x)`;
const bump = {pattern: wave, depth: 0.012};

export default scene({
    objects: [
        solid('sample', {
            at: [0, 0.22, 0],
            shape: lib.box({halfSize: [2.25, 0.18, 1.55]}).round(0.04),
            material: metal({specular: metals.copper, roughness: 0.005, bump}),
        }),
    ],
    environment: rakingLight(),
});
