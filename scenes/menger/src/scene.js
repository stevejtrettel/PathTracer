import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, gloss} from '../../../js/presets/index.js';

const size = knob('spongeSize', {label: 'Half-width', min: 0.6, max: 5, step: 0.05, value: 2.6});
const depth = knob('depth', {label: 'Subdivisions', type: 'int', min: 0, max: 7, value: 4});

// Blue glaze on the original cube, warm clay inside the cuts.
const ceramic = gloss({
    diffuse: glsl`boxDistance(q, vec3(${size})) > -0.001 ? vec3(0.04, 0.29, 0.37) : vec3(0.94, 0.52, 0.21)`,
    gloss: 0.075, roughness: 0.31,
});

export default scene({
    objects: [
        solid('sponge', {
            shape: lib.menger({size, depth}),
            material: ceramic,
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-6, 10, 8], radius: 4, power: 8, color: [1, 0.94, 0.82]}),
        sphereLight({name: 'rim', at: [9, 7, -3], radius: 3.5, power: 5, color: [0.66, 0.84, 1]}),
    ],
    sky: {type: 'gradient', top: [0.21, 0.30, 0.38], bottom: [0.018, 0.026, 0.05]},
    march: {epsilon: 0.0001},
});
