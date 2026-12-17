import {scene, solid, profile, lib, knob} from '../../../js/scenegen/index.js';
import {lapis, metal, gloss, matte, slate, windowRoom} from '../../../js/presets/index.js';

// An open lapis box and a single strand of ivory pearls.
const polish = knob('polish', {
    label: 'Pearl roughness',
    min: 0.07,
    max: 0.46,
    value: 0.245,
});
const flecks = knob('flecks', {
    label: 'Pyrite flecks',
    min: 0,
    max: 2.5,
    value: 1.22,
});

const stone = lapis({scale: 1.06, calcite: 0.022, flecks, roughness: 0.223});
const gilt = metal({specular: [1, 0.69, 0.247], roughness: 0.215});
const pearl = gloss({diffuse: [0.929, 0.781, 0.645], gloss: 0.17, roughness: polish});
const velvet = matte({diffuse: [0.038, 0.013, 0.037]});

const disk = (r, y, h, rounding) => profile.box({halfSize: [r, h], rounding}).translate([0, y]);
const bead = (r, y, t) => profile.circle({radius: t}).translate([r, y]);
const boxAt = [-1.127, 0.001, -0.515];
const lidAt = [1.172, 0.001, -0.766];

const box = disk(1.071, 0.41, 0.329, 0.065)
    .subtract(disk(0.951, 0.665, 0.358, 0.095), {blend: 0.038})
    .revolve();
const mounts = disk(1.035, 0.071, 0.07, 0.032)
    .union(bead(1.064, 0.157, 0.017))
    .union(bead(1.069, 0.664, 0.014))
    .union(disk(1.079, 0.734, 0.033, 0.012).subtract(disk(0.944, 0.73, 0.08, 0)))
    .revolve();
const lining = disk(0.952, 0.513, 0.184, 0.057)
    .subtract(disk(0.898, 0.702, 0.274, 0.044), {blend: 0.032})
    .revolve();

const lid = disk(1.069, 0.172, 0.103, 0.077)
    .union(disk(0.929, 0.051, 0.05, 0.023))
    .union(disk(0.92, 0.27, 0.044, 0.038), {blend: 0.057})
    .revolve();
const inlay = bead(1.068, 0.15, 0.016)
    .union(bead(0.957, 0.265, 0.022))
    .union(bead(0.762, 0.312, 0.009))
    .union(bead(0.721, 0.312, 0.005))
    .union(disk(0.234, 0.325, 0.031, 0.017))
    .union(bead(0.184, 0.359, 0.023))
    .revolve();
const button = lib.ball({radius: 0.174}).scale([1, 0.79, 1]).translate([0, 0.365, 0]);

// Wind inwards on the lining. The cosine rule gives the angular step
// between successive radii for a constant distance between centers.
const radius = 0.113;
const pitch = 0.232;
const points = [];
let angle = 0;
for (let i = 0; i <= 14; ++i) {
    const r = 0.662 - 0.022*i;
    const next = r - 0.022;
    points.unshift([-r*Math.sin(angle), 0.428 + radius, r*Math.cos(angle) - 0.02]);
    angle += Math.acos((r*r + next*next - pitch*pitch)/(2*r*next));
}

// A nearly vertical section hangs outside the front wall.
const drop = [
    [0.788, 0.722],
    [0.955, 0.881],
    [1.187, 0.866],
    [1.233, 0.639],
    [1.274, 0.411],
    [1.319, 0.183],
    [1.541, radius],
];
for (const [z, y] of drop) {
    points.push([0, y, z]);
}

// Turn out across the table, then curl back towards the lid.
const headings = [13, 41, 74, 106, 122, 121, 105, 82, 62, 59, 61, 68, 76, 88, 104, 127, 153, 177, 208];
for (const angle of headings) {
    const t = angle*Math.PI/180;
    const [x, , z] = points.at(-1);
    points.push([x + pitch*Math.sin(t), radius, z + pitch*Math.cos(t)]);
}

const balls = (centers, r) => centers
    .map(p => lib.ball({radius: r}).translate(p))
    .reduce((a, b) => a.union(b));
const knots = points.slice(1).map((p, i) => p.map((x, j) => (x + points[i][j])/2));
const [endX, , endZ] = points.at(-1);
const clasp = bead(0, 0, 0.017).bend({radius: 0.076, angle: 360})
    .translate([endX - 0.124, 0.018, endZ - 0.114])
    .union(lib.capsule({
        a: [endX, 0.104, endZ],
        b: [endX - 0.08, 0.025, endZ - 0.075],
        radius: 0.032,
    }));

export default scene({
    objects: [
        solid('box', {at: boxAt, shape: box, material: stone}),
        solid('mounts', {at: boxAt, shape: mounts, material: gilt}),
        solid('lining', {at: boxAt, shape: lining, material: velvet}),
        solid('lid', {at: lidAt, shape: lid, material: stone}),
        solid('inlay', {at: lidAt, shape: inlay, material: gilt}),
        solid('button', {at: lidAt, shape: button, material: pearl}),
        solid('necklace', {
            at: boxAt,
            shape: balls(points, radius).weather({scale: 0.061, depth: 0.0019, layers: 0}),
            material: pearl,
        }),
        solid('clasp', {at: boxAt, shape: balls(knots, 0.021).union(clasp), material: gilt}),
    ],
    ...windowRoom({
        table: slate({
            scale: 1.24,
            pigment: [0.63, 0.58, 0.62],
            gloss: 0.033,
            contrast: 0.71,
            roughness: 0.49,
        }),
        power: 5.8,
        fill: 1.85,
        windowZ: -1.86,
    }),
    march: {epsilon: 0.00007},
});
