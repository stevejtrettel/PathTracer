import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, matte, studio} from '../../../js/presets/index.js';

const x = knob('offsetX', {
    label: 'X offset',
    min: 0.55,
    max: 1.9,
    value: 1.48,
});
const z = knob('offsetZ', {
    label: 'Z offset',
    min: 0.55,
    max: 1.9,
    value: 0.85,
});

// mirror folds each point to (abs(x), y, abs(z)) before measuring the distance.
const ball = lib.ball({radius: 0.35}).translate([x, 0, z]);
const balls = solid('balls', {
    at: [0, 0.51, 0],
    shape: ball.mirror('xz'),
    material: gloss({diffuse: [0.85, 0.81, 0.72], roughness: 0.16}),
});

// Mark the two mirror planes where they cross the board.
const gold = matte({diffuse: [0.88, 0.39, 0.035]});
const chalk = matte({diffuse: [0.71, 0.79, 0.81]});
const blue = matte({diffuse: [0.026, 0.12, 0.19]});
const board = solid('board', {
    at: [0, 0.08, 0],
    shape: lib.box({halfSize: [2.45, 0.08, 2.45]}),
    material: blue
        .where(glsl`q.x > 0.0 && q.z > 0.0`, gold)
        .where(glsl`min(abs(q.x), abs(q.z)) < 0.02`, chalk),
});

export default scene({
    objects: [balls, board],
    environment: studio({size: 1.6, color: [0.19, 0.17, 0.155]}),
});
