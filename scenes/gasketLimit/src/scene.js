import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';
import source from './gasket.glsl?raw';

const {limitGasket} = shapes(source);
const width = knob('width', {
    label: 'Field level',
    min: 0.0001,
    max: 0.012,
    step: 0.0001,
    value: 0.002,
});

export default scene({
    objects: [
        solid('gasket', {
            shape: limitGasket({width}),
            material: gloss({diffuse: [0.82, 0.68, 0.48], gloss: 0.1, roughness: 0.26}),
        }),
    ],
    environment: portraitStudio({size: 3, color: [0.008, 0.014, 0.027], key: 5, rim: 24, fill: 1}),
    march: {epsilon: 0.000024, normalEpsilon: 0.00005, maxSteps: 550},
});
