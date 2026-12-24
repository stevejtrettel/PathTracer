import {linkGlass} from '../../shared/milnor/linkGlass.js';
import {metal, metals} from '../../../js/presets/index.js';
import {glsl} from '../../../js/scenegen/index.js';

// Distinguish z = ±iw² by the sign of Im(z conjugate(w²)).
const first = glsl`q.z*(q.x*q.x - q.y*q.y) > (dot(q, q) - 1.0)*q.x*q.y`;
const gold = metal({specular: [0.98, 0.57, 0.21], gloss: 0.76, roughness: 0.16});
const silver = metal({specular: metals.silver, gloss: 0.69, roughness: 0.135});

export default linkGlass(4, {
    seam: silver.where(first, gold),
    rotate: {axis: [0.9031, 0.1189, 0.41264], angle: 17.5},
    tint: [0.072, 0.43, 0.84], thickness: 0.086,
    glow: [0.39, 0.17, 0.07], center: [-1.6, 1.1],
});
