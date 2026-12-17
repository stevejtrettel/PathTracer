import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {glass, metal, metals} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import value from '../../shared/milnor/value.glsl?raw';
import source from './glass.glsl?raw';

const {eSevenCast} = shapes(value + source);

const width = knob('width', {
    label: 'Glass half-width',
    min: 0.004,
    max: 0.036,
    step: 0.001,
    value: 0.021,
});
const ior = knob('ior', {
    label: 'Glass index',
    min: 1,
    max: 1.6,
    step: 0.005,
    value: 1.19,
});

export default scene({
    objects: [
        solid('page', {
            shape: eSevenCast({width}),
            // Re F >= 4u³ - 3u - (1 - u²)^(3/2) > 0.13 for u = Re z >= 0.9.
            bound: glsl`length(q) - 4.5`,
            materials: {
                knot: metal({specular: metals.gold, gloss: 0.78, roughness: 0.19}),
                ring: metal({specular: metals.silver, gloss: 0.85, roughness: 0.16}),
                sheet: glass({ior, tint: [0.27, 0.78, 0.86], depth: 0.24, roughness: 0.006}),
            },
        }),
    ],
    environment: glassStudio({glow: [0.48, 0.18, 0.06], center: [2.4, -2.5]}),
    march: {epsilon: 0.000025, maxSteps: 1050},
});
