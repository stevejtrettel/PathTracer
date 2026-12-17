import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {diagonal, studio, stone} from '../../shared/mirrors/studio.js';
import source from './chamber.glsl?raw';

const {tangentRegion} = shapes(source);

const cut = knob('cut', {
    label: 'Section',
    min: -1.7,
    max: 1.72,
    step: 0.001,
    value: 0,
});

export default scene({
    objects: [
        solid('region', {
            shape: tangentRegion({cut}),
            material: stone,
        }),
    ].map(diagonal),
    environment: studio(),
    march: {epsilon: 0.00002, normalEpsilon: 0.00004, maxSteps: 650},
});
