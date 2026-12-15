import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, matte, studio} from '../../../js/presets/index.js';

const count = knob('count', {
    label: 'Sectors',
    type: 'int',
    min: 3,
    max: 12,
    step: 1,
    value: 8,
});
const radius = knob('radius', {
    label: 'Ring radius',
    min: 1.82,
    max: 2.02,
    value: 1.87,
});

// radial wraps the angle modulo one wedge, centered on the positive x axis.
const ball = lib.ball({radius: 0.35}).translate([radius, 0, 0]);
const balls = solid('balls', {
    at: [0, 0.51, 0],
    shape: ball.radial(count),
    material: gloss({diffuse: [0.85, 0.81, 0.72], roughness: 0.16}),
});

// Use the same angular fold for the spokes as for the spheres.
const gold = matte({diffuse: [0.88, 0.39, 0.035]});
const chalk = matte({diffuse: [0.71, 0.79, 0.81]});
const blue = matte({diffuse: [0.026, 0.12, 0.19]});
const halfAngle = glsl`PI / float(${count})`;
const normal = glsl`vec2(sin(${halfAngle}), -cos(${halfAngle}))`;
const wedge = glsl`opRadialY(q, float(${count})).xz`;
const board = solid('board', {
    at: [0, 0.08, 0],
    shape: lib.cylinder({radius: 2.55, halfHeight: 0.08, rounding: 0}),
    material: blue
        .where(glsl`dot(${normal}, vec2(q.x, abs(q.z))) > 0.0`, gold)
        .where(glsl`dot(${normal}, abs(${wedge})) < 0.018`, chalk),
});

export default scene({
    objects: [balls, board],
    environment: studio({size: 1.6, color: [0.19, 0.17, 0.155]}),
});
