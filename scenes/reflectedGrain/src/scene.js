import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {walnut, rakingLight} from '../../../js/presets/index.js';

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

// Walnut grain in the polish alone. The color is a uniform dark lacquer.
const finish = walnut({
    scale: 1.8,
    offset: [0.4, -0.55, 1.9],
    figure,
    textured: true,
    gloss: 0.15,
    roughness: polish,
}).with({diffuse: [0.045, 0.05, 0.06]});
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
