import {scene, solid, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {sphere, center, foot, study} from '../../shared/optics/paperweight.js';

const offset = knob('offset', {label: 'Hole offset', min: 0, max: 0.55, value: 0.215, step: 0.01});

// Both masses contribute to the same optical field. The index varies
// slightly across the glass surface because the masses are off center.
const binary = gradedIndex({
    ior: glsl`1.5*pow((1.0
        + 0.055/max(length(q + ${offset}*vec3(1, 0.36, 0)), 1e-4)
        + 0.038/max(length(q - ${offset}*vec3(1, 0.36, 0)), 1e-4))/1.093, 2.0)`,
});

export default scene({
    objects: [
        foot('base', 0),
        solid('paperweight', {at: center(0), shape: sphere, material: binary}),
    ],
    environment: study(3.2, 0.58),
    march: {epsilon: 0.0001, maxSteps: 800},
});
