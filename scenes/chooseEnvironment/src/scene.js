import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, matte, studio, windowRoom, backlitTable} from '../../../js/presets/index.js';

// Try studio() or backlitTable() in place of windowRoom({table}).
const table = matte({diffuse: [0.35, 0.32, 0.26]});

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
    environment: windowRoom({table}),
});
