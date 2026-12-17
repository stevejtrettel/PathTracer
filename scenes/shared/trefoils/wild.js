import {scene, solid, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import {necklaceShapes} from './geometry.js';
import source from './wild.glsl?raw';

const {wild} = necklaceShapes(source);

const depth = knob('depth', {
    label: 'Generation',
    type: 'int',
    min: 0,
    max: 3,
    value: 1,
});
const pearls = knob('pearls', {label: 'Show tangent pearls', type: 'bool', value: false});
const width = knob('width', {
    label: 'Maximum strand radius',
    min: 0.0001,
    max: 0.04,
    step: 0.0001,
    value: 0.012,
});

const ivory = gloss({diffuse: [0.79, 0.72, 0.61], gloss: 0.09, roughness: 0.13});
const silver = metal({specular: metals.silver, roughness: 0.26, gloss: 0.83});

export const wildTrefoil = scene({
    objects: [
        solid('necklace', {
            shape: wild({depth, pearls, width}),
            material: silver.where(glsl`partData == 1`, ivory),
        }),
    ],
    ...studio({floor: -1.3, color: [0.003, 0.01, 0.023]}),
    march: {epsilon: 0.000005, normalEpsilon: 0.00001, maxSteps: 650},
});
