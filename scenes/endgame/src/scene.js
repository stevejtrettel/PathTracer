import {scene, solid, profile, lib, trace, knob, glsl} from '../../../js/scenegen/index.js';
import {walnut, maple, slate, quadLight} from '../../../js/presets/index.js';

// A walnut queen stands over a fallen curly maple king.

const polish = knob('polish', {
    label: 'French polish roughness',
    min: 0.08,
    max: 0.46,
    value: 0.195,
});
const pores = knob('grainDepth', {
    label: 'Open grain',
    min: 0,
    max: 0.002,
    step: 0.0001,
    value: 0.0007,
});

const dark = walnut({
    textured: true,
    bump: pores,
    scale: 0.94,
    offset: [0.32, 0.15, 0.16],
    figure: 0.54,
    ringsPerUnit: 14,
    pigment: [0.86, 0.77, 0.74],
    gloss: 0.085,
    roughness: polish,
});
const light = maple({
    textured: true,
    bump: pores,
    scale: 1.09,
    offset: [0.63, 0.34, 0.25],
    figure: 1.1,
    ringsPerUnit: 12,
    pigment: [0.91, 0.96, 1.1],
    gloss: 0.075,
    roughness: polish,
});

// The lathe. Cut the cove of the stem, then turn the beads at the foot
// and the projecting collars under the neck.
const disk = (r, y, h, rounding) => profile.box({
    halfSize: [r, h],
    rounding,
}).translate([0, y]);
const bead = (r, y, t) => profile.circle({radius: t}).translate([r, y]);
const foot = disk(0.513, 0.053, 0.053, 0.023)
    .union(disk(0.561, 0.186, 0.095, 0.094))
    .union(disk(0.463, 0.305, 0.067, 0.048), {blend: 0.041})
    .union(bead(0.438, 0.359, 0.029));
const stem = disk(0.445, 1.13, 0.81, 0.06)
    .subtract(bead(2.55, 1.52, 2.39))
    .union(foot, {blend: 0.035})
    .union(bead(0.381, 0.473, 0.033))
    .union(disk(0.283, 1.734, 0.044, 0.042), {blend: 0.053})
    .union(disk(0.373, 1.843, 0.059, 0.056), {blend: 0.028})
    .union(disk(0.255, 1.942, 0.046, 0.035));
const neck = stem.union(
    disk(0.442, 2.222, 0.277, 0.027).subtract(bead(0.95, 1.938, 0.748)),
    {blend: 0.04},
);

// Scallop the rim with radial drill cuts. Leave a smaller dome inside.
const cutter = lib.capsule({a: [0, 2.485, 0], b: [0.57, 2.485, 0], radius: 0.113}).radial(9);
const queen = neck.subtract(disk(0.305, 2.51, 0.19, 0.061))
    .revolve()
    .subtract(cutter, {blend: 0.013})
    .union(lib.ball({radius: 0.258}).translate([0, 2.28, 0]))
    .union(lib.ball({radius: 0.098}).translate([0, 2.595, 0]), {blend: 0.024});

const cross = lib.box({halfSize: [0.049, 0.207, 0.047]})
    .union(lib.box({halfSize: [0.049, 0.043, 0.183]}).translate([0, 0.055, 0]))
    .round(0.014)
    .rotate([0, 1, 0], -60)
    .translate([0, 2.802, 0]);
const king = neck.intersect(disk(0.6, 1.2, 1.2, 0))
    .union(disk(0.416, 2.363, 0.072, 0.046))
    .union(disk(0.318, 2.45, 0.045, 0.032))
    .union(bead(0, 2.365, 0.279))
    .revolve()
    .union(cross);
const pawn = foot
    .union(disk(0.431, 0.737, 0.454, 0.07).subtract(bead(1.317, 1.058, 1.113)), {blend: 0.036})
    .union(disk(0.359, 1.118, 0.067, 0.064))
    .union(bead(0, 1.481, 0.363))
    .revolve();

// Turn along the wood's local x axis, then pose the finished piece.
const alongGrain = piece => piece.rotate([0, 0, 1], -90);
const upright = {axis: [0, 0, 1], angle: 90};
const square = 1.35;
const boardX = -0.32;
const rank = (x, z) => [boardX + square*x, 0.0003, square*z];

function pawnAt(name, x, z, wood) {
    return solid(name, {
        at: rank(x, z),
        rotate: upright,
        scale: 0.78,
        shape: alongGrain(pawn),
        material: wood({offset: [0, x, z], roughness: 0.23, gloss: 0.08}),
        bound: glsl`boxDistance(q - vec3(0.0, 0.72, 0.0), vec3(0.45, 0.74, 0.45))`,
    });
}

// Mirror one eased tile three times to get the 8 by 8 playing surface.
// Shift the cut through the log for each square of veneer.
let tiles = lib.box({halfSize: [square/2 - 0.008, 0.033, square/2 - 0.008]}).round(0.007);
for (const n of [0.5, 1, 2]) {
    tiles = tiles.translate([n*square, 0, n*square]).mirror('xz');
}
const cell = glsl`floor(q.xz / ${square})`;
const veneer = glsl`q + vec3(2.17, 0.41, 1.32)*dot(${cell}, vec2(1.0, 7.31))`;
const board = maple({
    point: veneer,
    scale: 1.4,
    figure: 0.58,
    pigment: [0.78, 0.84, 0.96],
    roughness: 0.19,
}).where(
    glsl`mod(dot(${cell}, vec2(1.0)), 2.0) < 1.0`,
    walnut({
        point: veneer,
        scale: 1.77,
        figure: 0.93,
        pigment: [0.54, 0.53, 0.55],
        roughness: 0.19,
    }),
);

export default scene({
    objects: [
        solid('queen', {
            at: rank(-0.5, 0.5),
            rotate: upright,
            shape: alongGrain(queen),
            material: dark,
            bound: glsl`boxDistance(q - vec3(0.0, 1.35, 0.0), vec3(0.57, 1.36, 0.57))`,
        }),
        // Tilt until the rounded foot and the smaller crown both touch the board.
        solid('king', {
            at: [2.335, 0.5726, 2.065],
            rotate: {axis: [0, 0, 1], angle: 183.77},
            shape: alongGrain(king),
            material: light,
            bound: glsl`boxDistance(q + vec3(1.5, 0.1, 0.0), vec3(1.57, 0.69, 0.57))`,
        }),
        pawnAt('guard', -1.5, -1.5, walnut),
        pawnAt('straggler', 1.5, -0.5, maple),
        pawnAt('sentry', 1.5, -3.5, walnut),
        solid('squares', {
            at: [boardX, -0.04, 0],
            shape: tiles,
            material: board,
        }),
        solid('frame', {
            at: [boardX, -0.239, 0],
            shape: lib.box({halfSize: [5.87, 0.132, 5.87]}).round(0.027),
            material: walnut({scale: 1.6, pigment: [0.56, 0.5, 0.48]}),
        }),
    ],
    lights: [
        quadLight({
            name: 'window',
            at: [-6, 4.3, 0.1],
            u: [0, 3.3, 0],
            v: [0, 0, 1.37],
            color: [1, 0.82, 0.62],
            power: 9,
        }),
        quadLight({
            name: 'rim',
            at: [13.8, 4.25, -3.75],
            u: [1.1, 0, 2.6],
            v: [0, 3.6, 0],
            color: [0.62, 0.79, 1],
            power: 8.8,
        }),
        quadLight({
            name: 'fill',
            at: [5.9, 4.6, 6.4],
            u: [1.7, 0, -1.7],
            v: [0, 3.8, 0],
            color: [1, 0.91, 0.81],
            power: 2.05,
        }),
    ],
    environment: trace.halfSpace('table', {
        at: [0, -0.398, 0],
        normal: [0, 1, 0],
        material: slate({scale: 2.5, contrast: 0.44, pigment: [0.39, 0.6, 0.76]}),
    }),
    sky: {type: 'gradient', top: [0.125, 0.156, 0.21], bottom: [0.022, 0.018, 0.016]},
    march: {epsilon: 0.00007},
});
