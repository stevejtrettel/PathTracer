import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {walnut, gloss, rakingLight} from '../../../js/presets/index.js';

const depth = knob('grainDepth', {
    label: 'Bump depth',
    max: 0.01,
    step: 0.0001,
    value: 0.005,
});
// The full finish: grain in the color, in the polish and in the relief.
const wood = walnut({
    scale: 1.6,
    offset: [0.4, -0.55, 1.9],
    textured: true,
    gloss: 0.11,
    roughness: 0.08,
    bump: depth,
});

// Hold the pigment fixed as the reflection changes across the three boards.
const pigment = {diffuse: wood.surface.diffuse, gloss: 0.11, roughness: 0.08};
const polish = {...pigment, roughness: wood.surface.roughness};

const board = lib.box({halfSize: [0.89, 0.16, 1.5]}).round(0.035);

function sample(name, x, material) {
    return solid(name, {
        at: [x, 0.195, 0],
        shape: board,
        material,
    });
}

export default scene({
    objects: [
        sample('colorOnly', -1.96, gloss(pigment)),
        sample('variedPolish', 0, gloss(polish)),
        sample('fullGrain', 1.96, wood),
    ],
    environment: rakingLight(),
});
