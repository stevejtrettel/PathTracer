import {scene, solid, profile, lib, trace, knob} from '../../../js/scenegen/index.js';
import {
    metal, gloss, walnut, maple, marble, slate, stoneware, quadLight,
} from '../../../js/presets/index.js';

// A turned walnut mill and open marble salt cellar on honed slate.
const polish = knob('polish', {
    label: 'Walnut roughness',
    min: 0.06,
    max: 0.46,
    value: 0.24,
});
const depth = knob('grainDepth', {
    label: 'Grain depth',
    min: 0,
    max: 0.004,
    step: 0.0001,
    value: 0.0018,
});
const figure = knob('figure', {
    label: 'Wood figure',
    min: 0,
    max: 1.5,
    value: 0.56,
});
const turned = walnut({
    textured: true,
    bump: depth,
    scale: 1.27,
    offset: [0, 0.13, 0.43],
    figure,
    gloss: 0.084,
    roughness: polish,
});
const blond = maple({textured: true, bump: 0.0012, scale: 0.98, gloss: 0.074, roughness: 0.235});
const brass = metal({specular: [0.92, 0.622, 0.258], roughness: 0.21});
const block = (r, y, h, rounding) => profile.box({
    halfSize: [r, h],
    rounding,
}).translate([0, y]);
const bead = (r, y, t) => profile.circle({radius: t}).translate([r, y]);

// Cut a long concave waist between two turned mouldings.
const shaft = block(0.554, 1.305, 1.075, 0.16)
    .subtract(bead(2.055, 1.695, 1.733), {blend: 0.095})
    .union(block(0.622, 0.128, 0.126, 0.055), {blend: 0.046})
    .union(bead(0.542, 0.723, 0.034))
    .union(block(0.593, 0.322, 0.069, 0.058))
    .union(block(0.511, 2.249, 0.108, 0.089), {blend: 0.06})
    .union(block(0.426, 2.382, 0.064, 0.026));
const crown = profile.circle({radius: 0.581}).translate([0, 2.957])
    .intersect(block(0.7, 2.989, 0.522, 0), {blend: 0.055});
const wood = shaft.union(crown).revolve().rotate([0, 0, 1], -90);
const screw = block(0.141, 3.609, 0.052, 0.01).revolve()
    .flute({direction: [0, 1, 0], spacing: 0.026, depth: 0.004});
const hardware = block(0.411, 2.456, 0.024, 0.009)
    .union(bead(0.622, 0.107, 0.013))
    .union(block(0.194, 3.523, 0.019, 0.008))
    .union(block(0.068, 3.552, 0.028, 0.007))
    .revolve().union(screw);
const mill = [-1.369, 0.001, -0.35];

// The lid's locating ring fits just inside the top of the cellar.
const well = block(0.649, 0.61, 0.484, 0.144);
const bowl = block(0.782, 0.38, 0.379, 0.074).subtract(well, {blend: 0.034}).revolve();
const heap = well.round(-0.001).revolve()
    .intersect(lib.ball({radius: 1.52}).translate([0, -0.779, 0]))
    .weather({scale: 0.042, depth: 0.036, layers: 0, seed: 3.7});
const cellar = [0.331, 0.001, 0.493];
const lid = block(0.781, 0.147, 0.083, 0.043)
    .union(block(0.627, 0.062, 0.061, 0.015)).revolve();
const finial = block(0.101, 0.239, 0.015, 0.009)
    .union(block(0.057, 0.282, 0.042, 0.01))
    .union(bead(0, 0.365, 0.114)).revolve();
const rest = [1.836, 0.001, -0.58];

// Give all seven peppercorns one weathering pass in table coordinates.
const spices = [
    [-1.61, 0.62],
    [-1.38, 0.698],
    [-1.47, 0.846],
    [-0.994, 1.06],
    [-0.794, 0.81],
    [1.42, 0.662],
    [1.595, 0.591],
];
const pepper = spices.map(([x, z]) => lib.ball({radius: 0.061}).translate([x, 0.054, z]))
    .reduce((a, b) => a.union(b)).weather({scale: 0.031, depth: 0.014, layers: 0, seed: 2});

export default scene({
    objects: [
        // Align the grain of the timber with the axis of the mill.
        solid('mill', {
            at: mill,
            rotate: {axis: [0, 0, 1], angle: 90},
            shape: wood,
            material: turned,
        }),
        solid('trim', {
            at: mill,
            shape: hardware,
            material: brass,
        }),
        solid('cellar', {
            at: cellar,
            shape: bowl,
            material: marble({scale: 1.11, width: 0.031, roughness: 0.22}),
        }),
        solid('salt', {
            at: cellar,
            shape: heap,
            material: stoneware({scale: 0.22, iron: 0, pigment: [1.18, 1.37, 1.72], roughness: 0.47}),
        }),
        solid('lid', {
            at: rest,
            shape: lid,
            material: blond,
        }),
        solid('knob', {
            at: rest,
            shape: finial,
            material: brass,
        }),
        solid('pepper', {
            shape: pepper,
            material: gloss({diffuse: [0.063, 0.028, 0.012], gloss: 0.04, roughness: 0.47}),
        }),
    ],
    lights: [
        quadLight({
            name: 'window',
            at: [-4.5, 3.8, 1.3],
            u: [0, 2.51, 0],
            v: [0, 0, 1.065],
            power: 6,
            color: [1, 0.88, 0.72],
        }),
        quadLight({
            name: 'horizon',
            at: [1.2, 5, -3.4],
            u: [2.2, 0, 0],
            v: [0, 1.36, 0],
            power: 4.6,
            color: [0.76, 0.85, 1],
        }),
        quadLight({
            name: 'strip',
            at: [4.45, 2.38, 1.84],
            u: [0, 2.16, 0],
            v: [0, 0, 0.39],
            power: 4,
        }),
    ],
    environment: trace.halfSpace('counter', {
        normal: [0, 1, 0],
        material: slate({scale: 2.7, contrast: 0.72, gloss: 0.051, roughness: 0.36}),
    }),
    sky: {type: 'gradient', top: [0.43, 0.48, 0.59], bottom: [0.04, 0.027, 0.015]},
    march: {epsilon: 0.00008},
});
