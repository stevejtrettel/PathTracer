import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {walnut, gloss, rakingLight} from '../../../js/presets/index.js';

const polish = knob('woodPolish', {
    label: 'Base roughness',
    min: 0.02,
    max: 0.4,
    value: 0.06,
});
const figure = knob('woodFigure', {
    label: 'Grain distortion',
    max: 2,
    value: 1.15,
});

// Borrow only the roughness field. The pigment and normals stay uniform.
const wood = walnut({
    scale: 1.8,
    offset: [0.4, -0.55, 1.9],
    figure,
    textured: true,
    roughness: polish,
});
const finish = gloss({
    diffuse: [0.045, 0.05, 0.06],
    gloss: 0.15,
    roughness: wood.surface.roughness,
});
const board = lib.box({halfSize: [2.26, 0.16, 1.58]}).round(0.055);

export default scene({
    objects: [
        solid('board', {
            at: [0, 0.215, 0],
            shape: board,
            material: finish,
        }),
    ],
    environment: rakingLight(),
});
