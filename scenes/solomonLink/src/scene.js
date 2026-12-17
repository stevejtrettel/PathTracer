import {milnorPortrait} from '../../shared/milnor/milnorPortrait.js';
import {gloss, metal, metals} from '../../../js/presets/index.js';
import {knob, material, glsl} from '../../../js/scenegen/index.js';

// z² + w⁴ factors as (z - iw²)(z + iw²). The sign of Im(z conj(w²))
// separates the components. Omit the positive stereographic denominators.
const first = glsl`q.z*(q.x*q.x - q.y*q.y) > (dot(q,q) - 1.0)*q.x*q.y`;
const blue = gloss({diffuse: [0.012, 0.115, 0.54], gloss: 0.17, roughness: 0.12, emit: [0.002, 0.027, 0.14]});
const gold = metal({specular: metals.gold, gloss: 0.63, roughness: 0.145});
const transmit = knob('transmission', {label: 'Transmission', value: 0.965});
const page = material({diffuse: [0.86, 0.94, 1], transmit, gloss: 0.036, roughness: 0.014});

export default milnorPortrait(4, {
    binding: blue.where(first, gold), width: 0.095, front: page,
    rotate: {axis: [0.9031, 0.1189, 0.41264], angle: 12.08},
    studio: {color: [0.055, 0.056, 0.07], key: 8, rim: 12},
});
