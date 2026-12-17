// Shallow dishes show the same pattern across a flat rim and a curved cut.
import {dishStudy} from '../../shared/studies/dishStudy.js';
import {knob, glsl} from '../../../js/scenegen/index.js';
import {oak, walnut, burl, celadon, stoneware} from '../../../js/presets/index.js';

const scale = knob('patternSize', {
    label: 'Pattern size',
    min: 0.3,
    max: 3,
    value: 1,
});
const slice = knob('sliceDepth', {
    label: 'Slice depth',
    min: -2,
    max: 2,
    value: 0,
});
const rays = knob('oakRays', {
    label: 'Oak rays',
    min: 0,
    max: 2,
    value: 0.8,
});
const figure = knob('budDepth', {
    label: 'Burl knots',
    min: 0,
    max: 1.8,
    value: 0.85,
});
const crackle = knob('crackle', {
    label: 'Celadon cracks',
    min: 0,
    max: 1.6,
    value: 0.72,
});
const iron = knob('iron', {
    label: 'Iron spots',
    min: 0,
    max: 0.6,
    value: 0.26,
});

const common = {scale, offset: glsl`vec3(0., 0., ${slice})`};
const samples = [
    oak({...common, rays}),
    walnut(common),
    burl({...common, figure}),
    celadon({...common, crackle}),
    stoneware({...common, iron}),
];

export default dishStudy(samples);
