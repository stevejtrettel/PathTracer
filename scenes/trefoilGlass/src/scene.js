import {linkGlass} from '../../shared/milnor/linkGlass.js';
import {metal} from '../../../js/presets/index.js';

// On the unit 3-sphere, z² + w³ = 0 traces the trefoil along the edge of the glass.
export default linkGlass(3, {
    seam: metal({specular: [0.96, 0.74, 0.425], gloss: 0.68, roughness: 0.18}),
    rotate: {axis: [0, 0, 1], angle: 36},
    tint: [0.04, 0.67, 0.61], thickness: 0.081,
    glow: [0.46, 0.195, 0.075], center: [2.15, -1.95],
});
