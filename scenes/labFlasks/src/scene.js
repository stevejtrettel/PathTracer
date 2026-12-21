import {scene, solid, profile, lib} from '../../../js/scenegen/index.js';
import {glass, gloss, maple, windowRoom} from '../../../js/presets/index.js';

// A conical flask, a round flask and a rack of test tubes on a white bench.

// Each drawing is [radius, height]. A wall is a thick line, and a block is
// a rectangle centered on the axis.
const wall = (a, b, thickness = 0.022) => profile.segment({a, b}).round(thickness);
const block = (r, y, h, rounding = 0) => profile.box({halfSize: [r, h], rounding}).translate([0, y]);
const below = level => block(3, level - 3, 3);
const borosilicate = glass({ior: 1.47, tint: [0.93, 0.98, 0.97], depth: 1});
const solution = (tint, depth = 0.6) => glass({ior: 1.34, tint, depth});

// The conical flask: a flat bottom, a sloping wall, a neck and a rolled lip.
const conical = wall([0, 0.03], [0.74, 0.03], 0.03)
    .union(wall([0.76, 0.07], [0.2, 1.3]), {blend: 0.05})
    .union(wall([0.2, 1.3], [0.2, 1.74]), {blend: 0.04})
    .union(profile.circle({radius: 0.034}).translate([0.215, 1.76]));
// The liquid fills the cone inside that wall. The drawing runs past the
// axis so that shrinking it leaves no hole down the middle.
const cone = profile.triangle({a: [-0.5, 0.062], b: [0.724, 0.062], c: [-0.5, 2.78]});

// The round flask: a ball flattened underneath, with a long neck.
const round = profile.circle({radius: 0.72}).translate([0, 0.7])
    .intersect(block(1, 1.03, 1))
    .union(block(0.17, 1.75, 0.5), {blend: 0.12});
const roundGlass = round.shell({inward: 0.024}).intersect(below(2.22));

// A test tube is a rounded rectangle with the top cut open.
const tube = block(0.115, 0.85, 0.85, 0.115);
const tubeGlass = tube.shell({inward: 0.016}).intersect(below(1.5));
const spacing = 0.42;
const row = shape => shape.repeat({spacing, limit: [2, 0, 0]});

// The rack: an upper shelf drilled through, a base, and two end boards.
const drill = lib.cylinder({radius: 0.13, halfHeight: 0.2, rounding: 0});
const shelf = lib.box({halfSize: [1.12, 0.035, 0.24]}).round(0.012);
const rack = shelf.translate([0, 0.95, 0]).subtract(row(drill.translate([0, 0.95, 0])))
    .union(shelf.translate([0, 0.05, 0]))
    .union(lib.box({halfSize: [0.04, 0.55, 0.24]}).round(0.012).translate([1.12, 0.55, 0]))
    .union(lib.box({halfSize: [0.04, 0.55, 0.24]}).round(0.012).translate([-1.12, 0.55, 0]));

const conicalAt = [-1.55, 0.001, 0.35];
const roundAt = [0.2, 0.001, -0.75];
const rackAt = [1.55, 0.001, 0.8];
const samples = [
    [[0.95, 0.72, 0.12], 0.95],
    [[0.95, 0.25, 0.1], 0.7],
    [[0.85, 0.08, 0.35], 1.05],
    [[0.45, 0.15, 0.85], 0.8],
    [[0.1, 0.4, 0.9], 0.6],
];

export default scene({
    objects: [
        solid('conical', {
            at: conicalAt,
            shape: conical.revolve(),
            material: borosilicate,
        }),
        solid('copper', {
            at: conicalAt,
            shape: cone.round(-0.003).intersect(below(0.62)).revolve(),
            material: solution([0.08, 0.5, 0.95]),
        }),
        solid('round', {
            at: roundAt,
            shape: roundGlass.revolve(),
            material: borosilicate,
        }),
        solid('permanganate', {
            at: roundAt,
            shape: round.round(-0.026).intersect(below(0.82)).revolve(),
            material: solution([0.75, 0.04, 0.55], 0.8),
        }),
        solid('tubes', {
            at: rackAt,
            rotate: {axis: [0, 1, 0], angle: -18},
            shape: row(tubeGlass.revolve().translate([0, 0.085, 0])),
            material: borosilicate,
        }),
        ...samples.map(([tint, level], i) => solid('sample' + i, {
            at: rackAt,
            rotate: {axis: [0, 1, 0], angle: -18},
            shape: tube.round(-0.018).intersect(below(level)).revolve()
                .translate([(i - 2)*spacing, 0.085, 0]),
            material: solution(tint, 0.25),
        })),
        solid('rack', {
            at: rackAt,
            rotate: {axis: [0, 1, 0], angle: -18},
            shape: rack,
            material: maple({scale: 0.9, roughness: 0.35}),
        }),
    ],
    environment: windowRoom({
        table: gloss({diffuse: [0.78, 0.78, 0.76], gloss: 0.04, roughness: 0.3}),
        power: 8,
        fill: 2.5,
        windowZ: -3,
    }),
    march: {epsilon: 0.0001},
});
