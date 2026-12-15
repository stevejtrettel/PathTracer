import {scene, solid, lib} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const block = lib.box({halfSize: [0.65, 0.65, 0.65]});
const ball = lib.ball({radius: 0.86}).translate([0.25, 0, 0.35]);
const clay = gloss({diffuse: [0.58, 0.16, 0.06]});

function sample(name, x, height, shape) {
    return solid(name, {
        at: [x, height, 0],
        shape,
        material: clay,
    });
}

export default scene({
    objects: [
        // Everything in either volume. The ball reaches below the block.
        sample('both', -2.35, 0.86, block.union(ball)),
        // Only the common volume.
        sample('overlap', 0, 0.65, block.intersect(ball)),
        // The part of the block outside the ball.
        sample('scoop', 2.35, 0.65, block.subtract(ball)),
    ],
    environment: studio(),
});
