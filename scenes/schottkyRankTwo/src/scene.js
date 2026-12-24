import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {glass, metal} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import source from './group.glsl?raw';

const pairRadius = knob('pairRadius', {
    label: 'Pairing radius',
    min: 0.09,
    max: 0.162,
    step: 0.001,
    value: 0.153,
});
const angle = knob('angle', {
    label: 'Pairing angle',
    min: 0,
    max: 6.283,
    value: 0.12,
});
const levels = knob('levels', {
    label: 'Disk pairings',
    type: 'int',
    min: 0,
    max: 6,
    value: 2,
});

const {branches} = shapes(source);

export default scene({
    objects: [
        solid('orbit', {
            shape: branches({angle, levels, pairRadius}),
            materials: {
                north: glass({
                    ior: 1.45,
                    tint: [0.024, 0.47, 0.64],
                    depth: 0.65,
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
    environment: glassStudio({
        glow: [0.39, 0.115, 0.036],
        center: [3.4, -4.7],
    }),
    march: {
        epsilon: 0.000009,
        normalEpsilon: 0.000018,
        maxSteps: 420,
    },
});
