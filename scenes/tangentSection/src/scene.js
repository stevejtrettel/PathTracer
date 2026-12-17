import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';
import {diagonal, studio, gold} from '../../shared/mirrors/studio.js';
import nested from '../../shared/mirrors/nested.glsl?raw';
import source from './section.glsl?raw';

const {nestedGlass, nestedRims} = shapes(nested + source);

const generations = knob('generations', {
    label: 'Generations',
    type: 'int',
    min: 0,
    max: 6,
    value: 3,
});
const offset = knob('offset', {
    label: 'Cut position',
    min: -1.7,
    max: 1.75,
    step: 0.001,
    value: 0.065,
});
const tilt = knob('tilt', {
    label: 'Plane tilt',
    min: -1,
    max: 1,
    step: 0.001,
    value: 0.19,
});
const rim = knob('rim', {
    label: 'Gold rim',
    min: 0,
    max: 0.015,
    step: 0.0005,
    value: 0.005,
});
const wall = knob('wall', {
    label: 'Glass thickness',
    min: 0.0005,
    max: 0.009,
    step: 0.0001,
    value: 0.0025,
});

export default scene({
    objects: [
        solid('shells', {
            shape: nestedGlass({generations, offset, tilt, wall, rim}),
            material: glass({ior: 1.26, absorb: [27, 5, 1.5]}),
        }),
        solid('rims', {
            shape: nestedRims({generations, offset, tilt, rim}),
            material: gold,
        }),
    ].map(diagonal),
    environment: studio(),
    march: {epsilon: 0.000018, normalEpsilon: 0.000036, maxSteps: 720},
});
