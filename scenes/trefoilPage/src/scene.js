import {milnorPortrait} from '../../shared/milnor/milnorPortrait.js';
import {metal, metals} from '../../../js/presets/index.js';
import {knob, material} from '../../../js/scenegen/index.js';

const transmit = knob('transmission', {label: 'Transmission', value: 0.95});
const binding = metal({specular: metals.silver, gloss: 0.64, roughness: 0.145});
const page = material({diffuse: [0.61, 0.94, 1], transmit, gloss: 0.042, roughness: 0.012});

export default milnorPortrait(3, {
    binding, width: 0.118, front: page,
    rotate: {axis: [-0.4509361, 0.0887333, 0.8881346], angle: 42.092852},
    height: () => 1.48409931,
    studio: {color: [0.055, 0.067, 0.088], key: 7, rim: 11, fill: 2},
});
