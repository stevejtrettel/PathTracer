import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';
import source from './porcelain.glsl?raw';

const {lace} = shapes(source);
const width = knob('width', {
    label: 'Field level',
    min: 0.0004,
    max: 0.03,
    step: 0.0002,
    value: 0.0044,
});
const r2 = knob('r2', {
    label: 'Inversion radius squared',
    min: 0.95,
    max: 1.3,
    step: 0.005,
    value: 1.2,
});

export default scene({
    objects: [
        solid('packing', {
            shape: lace({r2, width}),
            material: gloss({diffuse: [0.21, 0.46, 0.43], gloss: 0.065, roughness: 0.31}),
        }),
    ],
    environment: portraitStudio({size: 4, color: [0.013, 0.024, 0.046], key: 7, rim: 17}),
    march: {epsilon: 0.000055, normalEpsilon: 0.00009, maxSteps: 650},
});
