import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

// One shape can be used by many objects. Each has its own position and finish.
const sphere = lib.ball({radius: 1});

export default scene({
    objects: [
        solid('jade', {
            at: [-1.1, 1, 0],
            shape: sphere,
            material: gloss({diffuse: [0.025, 0.32, 0.28]}),
        }),
        solid('gold', {
            at: [1.1, 1, 0],
            shape: sphere,
            material: metal({specular: metals.gold}),
        }),
    ],
    environment: studio(),
});
