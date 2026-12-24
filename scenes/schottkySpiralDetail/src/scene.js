import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {glass, metal} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import source from './spiral.glsl?raw';

const contraction = knob('contraction', {
    label: 'Scale factor',
    min: 0.86,
    max: 0.93,
    step: 0.001,
    value: 0.917,
});
const twist = knob('twist', {
    label: 'Twist (radians)',
    min: 0.22,
    max: 0.46,
    step: 0.001,
    value: 0.375,
});
const depth = knob('depth', {
    label: 'Word length',
    type: 'int',
    min: 1,
    max: 100,
    value: 68,
});

// In the w-plane each step multiplies by contraction · exp(i twist).
// The change of coordinates (w − 1)/(w + 1) moves the fixed points to ±1.
const {spiral} = shapes(source);

export default scene({
    objects: [
        solid('orbit', {
            shape: spiral({contraction, twist, depth}),
            materials: {
                north: glass({
                    ior: 1.45,
                    tint: [0.024, 0.47, 0.64],
                    depth: 0.78,
                    roughness: 0.015,
                }),
                south: metal({
                    specular: [0.98, 0.61, 0.29],
                    gloss: 0.87,
                    roughness: 0.145,
                }),
            },
        }),
    ],
    environment: glassStudio({glow: [0.52, 0.15, 0.04], center: [3.1, -5.2]}),
    march: {epsilon: 0.000012, normalEpsilon: 0.000025, maxSteps: 420},
});
