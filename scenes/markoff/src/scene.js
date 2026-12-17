// At k = 4 the central component meets four outer sheets at the nodes
// (±2, ±2, ±2) with an even number of minus signs.
import {scene, varieties, knob} from '../../../js/scenegen/index.js';
import {studio, enamel, traceSurface} from '../../characterStudy.js';

const level = knob('markoffLevel', {
    label: 'Level k',
    min: -1,
    max: 7,
    step: 0.01,
    value: 4,
});
const radius = knob('windowRadius', {
    label: 'Window radius',
    min: 5.5,
    max: 6.5,
    step: 0.01,
    value: 5.6,
});

export default scene({
    objects: [
        traceSurface('cayley', varieties.markoff({level}), radius,
            enamel([0.018, 0.29, 0.325]), enamel([0.91, 0.71, 0.44]),
            {axis: [0, 0, 1], angle: 45}),
    ],
    ...studio(),
});
