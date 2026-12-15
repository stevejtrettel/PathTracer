import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {walnut, marble, studio} from '../../../js/presets/index.js';

const scale = knob('patternSize', {
    label: 'Pattern size',
    min: 0.6,
    max: 3,
    value: 1.5,
});
const wood = walnut({scale, figure: 0.9});
const block = lib.box({halfSize: [0.66, 0.66, 0.66]}).round(0.06);

export default scene({
    objects: [
        solid('across', {
            at: [-1.65, 0.72, 0],
            shape: block,
            material: wood,
        }),
        // Rotate the whole object. Its local x axis now points up.
        solid('upright', {
            at: [0, 0.72, 0],
            shape: block,
            material: wood,
            rotate: {axis: [0, 0, 1], angle: 90},
        }),
        solid('stone', {
            at: [1.65, 0.72, 0],
            shape: block,
            material: marble({scale, width: 0.06}),
        }),
    ],
    environment: studio(),
});
