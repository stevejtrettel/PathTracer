import {scene, solid, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';
import {necklaceShapes} from './geometry.js';
import source from './levels.glsl?raw';

const {levelSet} = necklaceShapes(source);

const depth = knob('depth', {
    label: 'Generation',
    type: 'int',
    min: 0,
    max: 16,
    value: 2,
});
const cutoff = knob('cutoff', {
    label: 'Stop below radius',
    min: 0,
    max: 0.02,
    step: 0.0001,
    value: 0,
});

export const trefoilPearls = scene({
    objects: [
        solid('necklace', {
            shape: levelSet({depth, cutoff}),
            material: gloss({diffuse: [0.79, 0.72, 0.61], gloss: 0.09, roughness: 0.13}),
        }),
    ],
    ...studio({floor: -1.3, color: [0.003, 0.01, 0.023]}),
    march: {epsilon: 0.000003, normalEpsilon: 0.000006, maxSteps: 720},
});
