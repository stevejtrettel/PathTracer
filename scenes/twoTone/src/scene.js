import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const split = knob('split', {label: 'Boundary', min: -1.6, max: 1.6, value: 0.26});
const paint = gloss({diffuse: [0.025, 0.32, 0.28]});
const brass = metal({specular: metals.brass});

const knot = lib.torusKnot({
    ringRadius: 0.96, orbitRadius: 0.4, tubeRadius: 0.27, turns: 2, twists: 3,
}).rotateY(30);

export default scene({
    objects: [
        solid('sample', {
            at: [0, 0.67, 0],
            shape: knot,
            material: paint.where(glsl`q.x > ${split}`, brass),
        }),
    ],
    environment: studio(),
});
