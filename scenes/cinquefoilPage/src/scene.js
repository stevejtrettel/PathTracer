import {milnorPortrait} from '../../shared/milnor/milnorPortrait.js';
import {metal, metals} from '../../../js/presets/index.js';
import {knob, material} from '../../../js/scenegen/index.js';

const transmit = knob('transmission', {label: 'Transmission', value: 0.94});
const binding = metal({specular: metals.gold, gloss: 0.68, roughness: 0.145}).with({emit: [0.21, 0.105, 0.018]});
const ruby = material({diffuse: [1, 0.39, 0.45], transmit, gloss: 0.036, roughness: 0.008});

export default milnorPortrait(5, {
    binding, width: 0.082, front: ruby,
    rotate: {axis: [0.21518, -0.03408, -0.97598], angle: 18.436},
    studio: {color: [0.037, 0.026, 0.045]},
});
