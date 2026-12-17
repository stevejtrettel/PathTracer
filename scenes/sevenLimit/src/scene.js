import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {quadLight} from '../../../js/presets/index.js';
import {diagonal, studio, ivory, radius} from '../../shared/mirrors/studio.js';
import source from './limit.glsl?raw';

const {sphericalLimit} = shapes(source);

const clipBall = knob('clipBall', {label: 'Spherical cut', type: 'bool', value: false});
const extent = knob('extent', {
    label: 'Viewing radius',
    min: 0.2,
    max: 10,
    step: 0.01,
    value: 2.5,
});
const folds = knob('folds', {
    label: 'Max inversions',
    type: 'int',
    min: 4,
    max: 160,
    value: 96,
});
const width = knob('width', {
    label: 'Thickness',
    min: 0.0001,
    max: 0.006,
    step: 0.0001,
    value: 0.0004,
});

// The unbounded set screens the studio from the camera's cavity.
// Place softboxes just behind the lens, leaving the forward view clear.
const interior = studio();
interior.lights = [
    quadLight({
        name: 'key',
        at: [-1.38, 0.78, 4.56],
        u: [0.235, 0, 0],
        v: [0, 0.155, 0],
        power: 5.5,
        color: [1, 0.9, 0.78],
    }),
    quadLight({
        name: 'strip',
        at: [-0.84, 0.52, 4.64],
        u: [0.072, 0, 0],
        v: [0, 0.25, 0],
        power: 4,
        color: [0.65, 0.8, 1],
    }),
    quadLight({
        name: 'fill',
        at: [-1.1, 0.4, 4.62],
        u: [0.15, 0, 0],
        v: [0, 0.07, 0],
        power: 1.5,
        color: [1, 0.94, 0.84],
    }),
];

export default scene({
    objects: [
        solid('limit', {
            shape: sphericalLimit({radius, clipBall, extent, width, folds}),
            material: ivory,
        }),
    ].map(diagonal),
    environment: interior,
    march: {epsilon: 0.000008, normalEpsilon: 0.000016, maxSteps: 550},
});
