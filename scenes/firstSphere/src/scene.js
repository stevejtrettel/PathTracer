import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

// The studio floor is at y = 0. Raise the center by one radius.
export default scene({
    objects: [
        solid('jade', {
            at: [0, 1, 0],
            shape: lib.ball({radius: 1}),
            material: gloss({diffuse: [0.025, 0.32, 0.28]}),
        }),
    ],
    environment: studio(),
});
