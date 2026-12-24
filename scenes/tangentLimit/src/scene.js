import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {diagonal, studio, ivory} from '../../shared/mirrors/studio.js';
import source from './limit.glsl?raw';

const {tangentOrbit} = shapes(source);

const steps = knob('steps', {
    label: 'Inversions',
    type: 'int',
    min: 1,
    max: 12,
    value: 6,
});
const adaptive = knob('adaptive', {
    label: 'Refine large spheres',
    type: 'bool',
    value: true,
});
const size = knob('size', {
    label: 'Target radius',
    min: 0.003,
    max: 0.08,
    step: 0.001,
    value: 0.032,
});

export default scene({
    objects: [
        solid('orbit', {
            shape: tangentOrbit({steps, size, adaptive}),
            material: ivory,
        }),
    ].map(diagonal),
    environment: studio(),
    march: {epsilon: 0.00002, normalEpsilon: 0.00004, maxSteps: 950},
});
