import {scene, solid, lib, trace} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, matte} from '../../../js/presets/index.js';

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

    // The upward normal gives us a tabletop at y = 0.
    // Look for the warm reflected light on the underside of the sphere.
    environment: trace.halfSpace('floor', {
        normal: [0, 1, 0],
        material: matte({diffuse: [0.54, 0.48, 0.4]}),
    }),
});
