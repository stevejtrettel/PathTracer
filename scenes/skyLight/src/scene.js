import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {metal, metals, gloss} from '../../../js/presets/index.js';

// With no studio, every escaping ray sees the sky. Try replacing the
// gradient below with {type: 'solid', color: [0.8, 0.8, 0.8]}.
export default scene({
    objects: [
        solid('brass', {
            at: [-0.72, 1, 0],
            shape: lib.torus({ringRadius: 0.74, tubeRadius: 0.26}),
            material: metal({specular: metals.brass, roughness: 0.11}),
        }),
        solid('jade', {
            at: [1.02, 0.66, 0.3],
            shape: lib.ball({radius: 0.66}),
            material: gloss({diffuse: [0.025, 0.32, 0.28], roughness: 0.14}),
        }),
    ],
    sky: {type: 'gradient', top: [0.48, 0.68, 0.95], bottom: [1, 0.81, 0.58]},
});
