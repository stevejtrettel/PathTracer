import {scene, surface, lib, variety, knob, glsl} from '../../../js/scenegen/index.js';
import {matte, isoline, isolines, studio} from '../../../js/presets/index.js';

const level = knob('level', {
    label: 'Height',
    min: -0.5,
    max: 0.7,
    value: 0,
});

// Thin contours every 0.15 units and one movable contour at y = level.
const mask = isolines(glsl`q.y / 0.15`, {width: 0.045});
const highlight = isoline(glsl`q.y`, {level, width: 0.009});
const orange = matte({diffuse: [1, 0.29, 0.015]});

const blue = matte({diffuse: [0.015, 0.12, 0.24]});
const ivory = matte({diffuse: [0.88, 0.82, 0.68]});
const finish = blue.where(mask, ivory).where(highlight, orange);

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
