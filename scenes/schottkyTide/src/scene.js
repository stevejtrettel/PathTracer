import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {glass, metal} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import source from './tide.glsl?raw';

const {tide} = shapes(source);

const radius = knob('radius', {
    label: 'Pairing radius',
    min: 0.34,
    max: 0.49999,
    step: 0.00001,
    value: 0.49996,
});
const twist = knob('twist', {
    label: 'Twist (radians)',
    min: 0,
    max: 6.28,
    step: 0.0001,
    value: 3.137,
});
const depth = knob('depth', {
    label: 'Word length',
    type: 'int',
    min: 1,
    max: 64,
    value: 44,
});

export default scene({
    objects: [
        solid('orbit', {
            shape: tide({radius, twist, depth}),
            materials: {
                north: glass({ior: 1.45, tint: [0.024, 0.47, 0.64], depth: 0.38, roughness: 0.015}),
                south: metal({specular: [0.98, 0.61, 0.29], gloss: 0.87, roughness: 0.145}),
            },
        }),
    ],
    environment: glassStudio({glow: [0.52, 0.15, 0.04], center: [3.6, -5.3]}),
    march: {epsilon: 0.000012, normalEpsilon: 0.000025, maxSteps: 420},
});
