import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const clay = gloss({diffuse: [0.68, 0.46, 0.23]});

function place(name, x, height, shape) {
    return solid(name, {
        at: [x, height, 0],
        shape,
        material: clay,
    });
}

export default scene({
    objects: [
        place('sphere', -2.1, 0.58, lib.ball({radius: 0.58})),
        place('cube', -0.7, 0.52, lib.box({halfSize: [0.52, 0.52, 0.52]})),
        place('column', 0.7, 0.72, lib.cylinder({
            radius: 0.49,
            halfHeight: 0.72,
            rounding: 0,
        })),
        // The center of the upright ring sits at 0.44 + 0.18.
        place('ring', 2.1, 0.62, lib.torus({ringRadius: 0.44, tubeRadius: 0.18})),
    ],
    environment: studio(),
});
