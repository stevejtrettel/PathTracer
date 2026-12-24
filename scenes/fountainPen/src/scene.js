import {scene, solid, group, lib, profile, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, glass, gloss, marble, windowRoom} from '../../../js/presets/index.js';

const gold = metal({specular: metals.gold, roughness: 0.19});
const lacquer = gloss({diffuse: [0.008, 0.013, 0.019], gloss: 0.095, roughness: 0.1});

// Turn the pen along x, measuring from the point of the nib.
const tube = (radius, start, end, rounding) => lib.cylinder({
    radius, halfHeight: (end - start)/2, rounding,
}).rotateZ(-90).translate([(start + end)/2, 0, 0]);

const barrel = tube(0.19, 1.4, 4.38, 0.085)
    .union(tube(0.145, 0.72, 1.42, 0.03))
    .union(tube(0.164, 0.71, 0.76, 0.01));
const trim = lacquer
    .where(glsl`q.x < 0.77 || abs(q.x - 1.43) < 0.035`, gold)
    .where(glsl`abs(q.x - 1.53) < 0.012 || abs(q.x - 4.2) < 0.027`, gold);

// Clip a curved sheet to the nib outline, then drill the vent and slit the tip.
const outline = profile.triangle({a: [0, 0], b: [0.5, 0.18], c: [0.5, -0.18]})
    .union(profile.triangle({a: [0.48, 0.18], b: [0.48, -0.18], c: [1, 0]}))
    .extrude(0.3).rotateX(90);
const nib = tube(0.2, -0.05, 0.73, 0).shell({inward: 0.016})
    .translate([0, -0.09, 0])
    .intersect(outline)
    .subtract(lib.halfSpace({normal: [0, 1, 0]}).translate([0, -0.09, 0]))
    .subtract(lib.cylinder({
        radius: 0.034,
        halfHeight: 0.3,
        rounding: 0,
    }).translate([0.42, 0, 0]))
    .subtract(lib.box({halfSize: [0.42, 0.3, 0.007]}))
    .union(lib.ball({radius: 0.019}).translate([0, 0.1, 0]));

const pen = group('pen', [
    solid('barrel', {
        shape: barrel,
        material: trim,
    }),
    solid('nib', {
        shape: nib,
        material: gold,
    }),
    solid('feed', {
        shape: tube(0.075, 0.29, 0.73, 0.025),
        material: lacquer,
    }),
]);

const cap = tube(0.223, 0, 1.78, 0.065)
    .subtract(tube(0.194, -0.02, 1.6, 0.018));
const clip = lib.capsule({a: [0.47, 0.277, 0], b: [1.64, 0.253, 0], radius: 0.035})
    .union(lib.ball({radius: 0.054}).translate([0.47, 0.277, 0]));
const lid = group('lid', [
    solid('cap', {
        shape: cap,
        material: lacquer.where(glsl`abs(q.x - 0.15) < 0.055 || q.x > 1.6`, gold),
    }),
    solid('clip', {
        shape: clip,
        material: gold,
    }),
]);

const block = lib.box({halfSize: [0.47, 0.32, 0.47]}).round(0.105);
const neck = lib.cylinder({radius: 0.36, halfHeight: 0.14, rounding: 0.03});
const bore = lib.cylinder({radius: 0.26, halfHeight: 0.35, rounding: 0});
const bottle = block.union(neck.translate([0, 0.5, 0]), {blend: 0.05})
    .subtract(bore.translate([0, 0.44, 0]))
    .subtract(block.scale(0.74));

export default scene({
    objects: [
        pen.rotateY(26).translate([-1.79, 0.19, 1.23]),
        lid.rotateX(25).rotateY(17).translate([-0.02, 0.223, -0.92]),
        solid('inkwell', {
            at: [-1.12, 0.425, -0.55],
            shape: bottle.rotateY(-15),
            material: glass({ior: 1.52, tint: [0.82, 0.94, 0.95], depth: 1}),
        }),
        solid('ink', {
            at: [-1.12, 0.345, -0.55],
            shape: block.scale([0.73, 0.54, 0.73]).rotateY(-15),
            material: glass({ior: 1.34, absorb: [19, 11, 3]}),
        }),
    ],
    environment: windowRoom({table: marble({scale: 4}), power: 6, fill: 2.5}),
    march: {epsilon: 0.0001},
});
