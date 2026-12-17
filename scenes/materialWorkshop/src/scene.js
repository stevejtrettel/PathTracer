import {scene, solid, lib, trace, knob, glsl} from '../../../js/scenegen/index.js';
import {
    marble, concrete, agate, granite, walnut, maple, oak, slate, matte, sphereLight,
} from '../../../js/presets/index.js';

// Two rows of samples. All eight share the same dimensions, cut and lights.
const scale = knob('patternSize', {
    label: 'Pattern size',
    min: 0.25,
    max: 3,
    value: 1,
});
const slice = knob('sliceDepth', {
    label: 'Slice through grain',
    min: -2,
    max: 2,
    value: 0,
});
const drill = knob('drillRadius', {
    label: 'Hole radius',
    min: 0.015,
    max: 0.17,
    value: 0.079,
});
const pores = knob('concretePores', {
    label: 'Concrete pores',
    min: 0,
    max: 0.48,
    value: 0.2,
});
const aggregate = knob('aggregate', {
    label: 'Aggregate contrast',
    min: 0,
    max: 0.9,
    value: 0.32,
});
const distortion = knob('agateWarp', {
    label: 'Agate distortion',
    min: 0,
    max: 1.2,
    value: 0.32,
});
const bands = knob('growthBands', {
    label: 'Agate bands',
    min: 2,
    max: 30,
    value: 12,
});
const veins = knob('seamWidth', {
    label: 'Marble veins',
    min: 0.005,
    max: 0.14,
    step: 0.001,
    value: 0.035,
});
const figure = knob('woodFigure', {
    label: 'Wood figure',
    min: 0,
    max: 1.6,
    value: 0.75,
});
const layers = knob('slateLayers', {
    label: 'Slate layers',
    min: 3,
    max: 36,
    value: 18,
});
const contrast = knob('slateContrast', {
    label: 'Slate contrast',
    min: 0,
    max: 2,
    value: 1,
});

const common = {scale, offset: glsl`vec3(0., 0., ${slice})`};
const samples = [
    marble({...common, width: veins}),
    concrete({...common, pores, aggregate}),
    agate({...common, bands, distortion}),
    granite(common),
    walnut({...common, figure}),
    maple({...common, figure}),
    oak(common),
    slate({...common, layers, contrast}),
];

const hole = lib.cylinder({radius: drill, halfHeight: 0.35, rounding: 0})
    .rotate([1, 0, 0], 90)
    .translate([-0.46, 0.46, 0]);
const block = lib.box({halfSize: [0.575, 0.575, 0.076]})
    .round(0.065)
    .subtract(hole)
    .round(0.009);

export default scene({
    objects: samples.map((material, i) => solid('sample' + i, {
        at: [(i % 4 - 1.5)*1.48, i < 4 ? 0.76 : -0.76, 0.15],
        shape: block,
        material,
    })),
    lights: [
        sphereLight({name: 'key', at: [-5, -2.5, 4.6], radius: 1.95, power: 6.8, color: [1, 0.91, 0.81]}),
        sphereLight({name: 'rim', at: [5, 3, 3], radius: 1.75, power: 4.6, color: [0.74, 0.86, 1]}),
    ],
    environment: trace.halfSpace('paper', {
        normal: [0, 0, 1],
        material: matte({diffuse: [0.066, 0.065, 0.071]}),
    }),
    sky: {type: 'gradient', top: [0.52, 0.63, 0.76], bottom: [0.21, 0.18, 0.16]},
    march: {epsilon: 0.00008},
});
