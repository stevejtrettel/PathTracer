import {scene, solid, shapes, knob, lib} from '../../../js/scenegen/index.js';
import {studio, metal, metals, gloss} from '../../../js/presets/index.js';
import source from './arches.glsl?raw';

const {arches} = shapes(source);
const levels = knob('levels', {
    label: 'Generations',
    type: 'int',
    min: 1,
    max: 192,
    value: 160,
});
const brass = metal({specular: metals.gold, roughness: 0.23});
const stone = gloss({diffuse: [0.013, 0.032, 0.039], gloss: 0.17, roughness: 0.18});

export default scene({
    objects: [
        solid('arches', {
            shape: arches({levels}),
            at: [0, 0.191, 0],
            material: brass,
        }),
        solid('slate', {
            shape: lib.box({halfSize: [2.23, 0.09, 0.32]}).round(0.014),
            at: [0, 0.09, 0],
            material: stone,
        }),
        solid('inlay', {
            shape: lib.box({halfSize: [2.246, 0.005, 0.336]}),
            at: [0, 0.05, 0],
            material: brass,
        }),
    ],
    ...studio({size: 1.4, color: [0.055, 0.084, 0.117]}),
    march: {epsilon: 0.000008, maxSteps: 450},
});
