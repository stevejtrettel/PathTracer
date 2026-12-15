import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, matte, grid, studio} from '../../../js/presets/index.js';

const spacing = knob('spacing', {
    label: 'Cell width',
    min: 1.08,
    max: 1.36,
    value: 1.29,
});

// repeat subtracts the nearest cell center, limited to two steps in x and one in z.
const ball = lib.ball({radius: 0.35});
const balls = solid('balls', {
    at: [0, 0.51, 0],
    shape: ball.repeat({spacing, limit: [2, 0, 1]}),
    material: gloss({diffuse: [0.85, 0.81, 0.72], roughness: 0.16}),
});

// The grid lines fall halfway between neighboring centers.
const gold = matte({diffuse: [0.88, 0.39, 0.035]});
const chalk = matte({diffuse: [0.71, 0.79, 0.81]});
const blue = matte({diffuse: [0.026, 0.12, 0.19]});
const cell = glsl`q.xz / ${spacing}`;
const board = solid('board', {
    at: [0, 0.08, 0],
    shape: lib.box({halfSize: glsl`vec3(2.5 * ${spacing}, 0.08, 1.5 * ${spacing})`}),
    material: blue
        .where(glsl`max(abs(q.x), abs(q.z)) < 0.5 * ${spacing}`, gold)
        .where(grid(glsl`${cell} + 0.5`, {width: 0.014}), chalk),
});

export default scene({
    objects: [balls, board],
    environment: studio({size: 1.6, color: [0.19, 0.17, 0.155]}),
});
