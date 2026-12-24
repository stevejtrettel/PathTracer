import {scene, surface, lib, variety, knob, glsl} from '../../../js/scenegen/index.js';
import {matte, checker, studio} from '../../../js/presets/index.js';

const spacing = knob('spacing', {label: 'Cell size', min: 0.2, max: 1, value: 0.5});

// One unit in uv spans one square.
const uv = glsl`q.xz / ${spacing}`;
const mask = checker(uv);

const blue = matte({diffuse: [0.015, 0.12, 0.24]});
const ivory = matte({diffuse: [0.88, 0.82, 0.68]});
const finish = blue.where(mask, ivory);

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
