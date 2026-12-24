import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';
import source from './gasket.glsl?raw';

const {mirrorGasket} = shapes(source);

// Try π/5, π/6 and π/7 to see the openings widen.
const order = knob('order', {
    label: 'Mirror angle',
    type: 'int',
    min: 4,
    max: 10,
    value: 5,
    choices: ['π/4 · section', 'π/5', 'π/6', 'π/7', 'π/8', 'π/9', 'π/10'],
});
const width = knob('width', {
    label: 'Thickness',
    min: 0.0001,
    max: 0.012,
    step: 0.0001,
    value: 0.002,
});

const cut = knob('cut', {
    label: 'Section depth',
    min: 0,
    max: 1,
    step: 0.005,
    value: 0,
});

export default scene({
    objects: [
        solid('gasket', {
            shape: mirrorGasket({width, order, cut}),
            material: gloss({diffuse: [0.82, 0.68, 0.48], gloss: 0.1, roughness: 0.26}),
        }),
    ],
    environment: portraitStudio({size: 3, color: [0.008, 0.014, 0.027], key: 5, rim: 24, fill: 1}),
    march: {epsilon: 0.000024, normalEpsilon: 0.00005, maxSteps: 550},
});
