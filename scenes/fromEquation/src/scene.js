import {scene, solid, variety, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const level = knob('level', {
    label: 'Level',
    min: 0.5,
    max: 1.4,
    value: 1.18,
});

// At x = 0 the expression is at least 1, so levels below 1 split the surface in two.
const shape = variety('(x^2 - 1)^2 + y^2 + z^2', {level});

export default scene({
    objects: [
        solid('quartic', {
            // The lowest points are at x = ±1, y = -sqrt(level), z = 0.
            at: [0, glsl`sqrt(${level})`, 0],
            shape,
            material: gloss({diffuse: [0.02, 0.32, 0.28], roughness: 0.18}),
        }),
    ],
    environment: studio(),
});
