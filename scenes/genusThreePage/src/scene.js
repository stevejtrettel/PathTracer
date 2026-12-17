import {milnorPortrait} from '../../shared/milnor/milnorPortrait.js';
import {gloss} from '../../../js/presets/index.js';
import {knob, material} from '../../../js/scenegen/index.js';

// The (3,4) torus knot bounds a page of genus (3-1)(4-1)/2 = 3.
const transmit = knob('transmission', {label: 'Transmission', value: 0.975});
const page = material({diffuse: [0.68, 1, 0.92], transmit, gloss: 0.025, roughness: 0.008});
const ivory = gloss({diffuse: [0.88, 0.76, 0.55], gloss: 0.16, roughness: 0.14, emit: [0.15, 0.115, 0.07]});

export default milnorPortrait(4, {
    m: 3, binding: ivory, width: 0.072, front: page,
    rotate: {axis: [0.96074, 0.11796, 0.25112], angle: 89.59},
    studio: {color: [0.034, 0.041, 0.046], key: 8, rim: 16},
});
