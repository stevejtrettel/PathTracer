import {scene, solid, profile, knob, glsl} from '../../../js/scenegen/index.js';
import {
    celadon, stoneware, glass, walnut, slate, windowRoom,
} from '../../../js/presets/index.js';

// A tokkuri and two ochoko on a carved walnut tray.
const crackle = knob('crackle', {
    label: 'Glaze crackle',
    min: 0,
    max: 1,
    value: 0.51,
});
const polish = knob('polish', {
    label: 'Glaze roughness',
    min: 0.045,
    max: 0.4,
    value: 0.146,
});
const depth = knob('glazeDepth', {
    label: 'Glaze relief',
    min: 0,
    max: 0.0018,
    step: 0.0001,
    value: 0.0015,
});
const indigo = [0.067, 0.225, 0.39];
const clay = stoneware({scale: 0.52, pigment: [0.39, 0.265, 0.18]});
const timber = walnut({textured: true, bump: 0.0012, scale: 1.27, figure: 0.59, gloss: 0.073});

// Glaze pools darker and glossier in the dimples. A lighter wash breaks
// across the high spots, with a finer network of cracks over the wash.
const dimples = glsl`(fbm2(19.0*q) - 0.5)`;
const glaze = (color, offset) => celadon({
    cells: 9,
    crackle,
    gloss: 0.076,
    offset,
    bump: {pattern: dimples, depth},
    pigment: glsl`${color} * (0.68 + 0.8 * fbm(6.0*q) - 0.85 * ${dimples})`,
    roughness: glsl`${polish} * (1.0 - 0.64 * ${dimples})`,
});
const blue = glaze(indigo, [0, 0, 0]);
const jade = glaze([1.16, 1.04, 1.08], [1, 0, 0]);

const block = (r, low, high, rounding) => profile.box({
    halfSize: [r, (high - low)/2],
    rounding,
})
    .translate([0, (low + high)/2]);
const foot = (r, width, h) => profile.box({halfSize: [width, h/2], rounding: 0.012})
    .translate([r, h/2]).revolve();

// Throw the shoulder into a narrow neck. A second, smaller turning
// cuts the interior, opening the neck through the flared mouth.
const body = block(0.795, 0.031, 1.92, 0.68)
    .union(block(0.25, 1.48, 2.51, 0.08), {blend: 0.39})
    .union(block(0.343, 2.51, 2.65, 0.063), {blend: 0.15});
const interior = block(0.714, 0.163, 1.84, 0.61)
    .union(block(0.182, 1.44, 2.85, 0.07), {blend: 0.39})
    .union(block(0.30, 2.612, 2.85, 0.048), {blend: 0.115});
const flask = body.revolve().flute({direction: [0, 1, 0], spacing: 0.095, depth: 0.0022})
    .subtract(interior.revolve(), {blend: 0.034});

// Both cups come from the same turned blank. The hollow also defines
// the edge of the clear sake in the front cup.
const cavity = block(0.434, 0.155, 1.13, 0.36);
const cup = block(0.493, 0.039, 1.12, 0.427)
    .intersect(block(0.6, -0.1, 0.61, 0), {blend: 0.048})
    .subtract(cavity, {blend: 0.055}).revolve();
const sake = cavity.round(-0.001).intersect(block(0.55, 0, 0.466, 0)).revolve();

// Round the plan of the tray before rounding its top and bottom edges.
const trayBlank = (w, d, r, h) => profile.box({halfSize: [w, d], rounding: r})
    .extrude(h, {rounding: 0.035}).rotate([1, 0, 0], 90);
const tray = trayBlank(2.08, 1.24, 0.58, 0.11)
    .subtract(trayBlank(1.985, 1.145, 0.485, 0.13).translate([0, 0.132, 0]), {blend: 0.036});
const seat = 0.114;
const carafe = [-0.817, seat, -0.205];
const near = [0.433, seat, 0.555];
const far = [1.36, seat, -0.33];

export default scene({
    objects: [
        solid('tray', {
            at: [0, 0.111, 0],
            shape: tray,
            material: timber,
        }),
        solid('tokkuri', {
            at: carafe,
            shape: flask,
            material: blue,
        }),
        solid('bottleFoot', {
            at: carafe,
            shape: foot(0.332, 0.044, 0.102),
            material: clay,
        }),
        ...[near, far].flatMap((at, i) => [
            solid('ochoko' + i, {
                at,
                shape: cup,
                material: i ? blue : jade,
            }),
            solid('cupFoot' + i, {
                at,
                shape: foot(0.193, 0.037, 0.083),
                material: clay,
            }),
        ]),
        solid('sake', {
            at: near,
            shape: sake,
            material: glass({ior: 1.34, tint: [1, 0.974, 0.9]}),
        }),
    ],
    ...windowRoom({
        table: slate({
            scale: 1.3,
            pigment: [1.14, 1.08, 0.95],
            contrast: 1.13,
            gloss: 0.038,
            roughness: 0.44,
        }),
        power: 6.8,
        fill: 3.3,
        windowZ: 0.42,
    }),
    march: {epsilon: 0.00008},
});
