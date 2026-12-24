import {scene, surface, lib, variety, glsl} from '../../../js/scenegen/index.js';
import {matte, colorRamp, studio} from '../../../js/presets/index.js';

// The clipped saddle runs from about -0.6 to 0.8 in height.
const color = colorRamp(glsl`q.y`, {
    min: -0.6, max: 0.8,
    from: [0.008, 0.045, 0.28],
    to: [1, 0.56, 0.025],
});
const finish = matte({diffuse: color});

export default scene({
    objects: [
        surface('saddle', {
            shape: variety('y - 0.2*x^2 + 0.42*z^2'),
            clip: lib.box({halfSize: [2, 1, 1.2]}),
            front: finish,
            back: finish,
        }),
    ],
    environment: studio({floor: -0.61}),
});
