import {trace, scene, solid, glsl, knob} from '../../../js/scenegen/index.js';
import {
    marble, concrete, agate, lapis, granite, slate, celadon, stoneware,
    walnut, maple, oak, burl, matte, sphereLight,
} from '../../../js/presets/index.js';

const rows = [
    [marble, concrete, agate, lapis],
    [slate, celadon, stoneware, granite],
    [walnut, maple, oak, burl],
];

// The same samples, cut and lighting for every study, so the pictures can be compared.
export function materialStudy(shape, height) {
    const scale = knob('patternSize', {
        label: 'Pattern size',
        min: 0.35,
        max: 2.5,
        value: 1,
    });
    const slice = knob('sliceDepth', {
        label: 'Slice depth',
        min: -2,
        max: 2,
        value: 0,
    });
    const cut = {scale, offset: glsl`vec3(0., 0., ${slice})`};
    return scene({
        objects: rows.flatMap((row, j) => row.map((finish, i) => solid('sample' + j + '_' + i, {
            at: [(i - (row.length - 1)/2)*1.53, (1 - j)*1.55, height],
            shape,
            material: finish(cut),
        }))),
        lights: [
            sphereLight({name: 'key', at: [-6, -3, 6], radius: 2.3, power: 7, color: [1, 0.93, 0.83]}),
            sphereLight({name: 'rim', at: [6, 4, 4], radius: 2, power: 5, color: [0.77, 0.88, 1]}),
        ],
        environment: trace.halfSpace('paper', {
            normal: [0, 0, 1],
            material: matte({diffuse: [0.139, 0.131, 0.125]}),
        }),
        sky: {type: 'gradient', top: [0.56, 0.63, 0.74], bottom: [0.21, 0.18, 0.16]},
        march: {epsilon: 0.00008},
    });
}
