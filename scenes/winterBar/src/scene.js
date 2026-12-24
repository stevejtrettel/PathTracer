import {scene, solid, profile, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, gloss, metal, metals, walnut, quadLight, pointCloudDistance} from '../../../js/presets/index.js';
import {barRoom, bottle} from '../../shared/bar/bar.js';

// A Negroni at the window seat, with bottles on a lit shelf.

const strength = knob('strength', {
    label: 'Bitters',
    min: 0.3,
    max: 2,
    value: 1,
});
const melt = knob('iceMelt', {
    label: 'Ice melt',
    min: 0,
    max: 0.06,
    step: 0.001,
    value: 0.03,
});

const negroniColor = [0.145, 1.91, 3.2];

// The cross section is a rounded rectangle in [radius, height]
// with a smaller one taken out of it, leaving a heavy base.
const wall = 0.09;
function rocksGlass(radius, height, base){
    const outside = profile.box({halfSize: [radius, height/2], rounding: 0.1})
        .translate([0, height/2]);
    const inside = profile.box({halfSize: [radius - wall, height/2], rounding: 0.12})
        .translate([0, base + height/2]);

    // The drink is the inside up to its level, with a small rise where
    // the surface meets the glass.
    function pour(level){
        const meniscus = profile.circle({radius: 0.04}).translate([radius - wall + 0.02, level]);
        const fill = profile.box({halfSize: [radius, level/2]})
            .translate([0, level/2])
            .union(meniscus, {blend: 0.045});
        return inside.intersect(fill).revolve();
    }
    // Polish a dozen flats on the lower wall. The rim stays round.
    const flats = profile.polygon({sides: 12, radius})
        .extrude(height)
        .rotateX(90)
        .union(lib.halfSpace({normal: [0, -1, 0]}).translate([0, 0.68*height, 0]), {blend: 0.1});
    const shell = outside.subtract(inside, {blend: 0.025}).revolve();
    return {shape: shell.intersect(flats, {blend: 0.009}), pour};
}
const crystal = glass({ior: 1.52, absorb: [0.03, 0.005, 0.02]});

// A single block of ice with one corner above the surface.
const level = 1.53;
const ice = lib.box({halfSize: [0.48, 0.48, 0.48]}).round(0.095)
    .weather({scale: 0.36, depth: melt, layers: 0, seed: 2.7})
    .rotateZ(-12)
    .rotateY(29)
    .translate([0, level - 0.42, 0]);

// The glass is listed before what it holds, so it owns the wall they share.
function negroni(name, x, z){
    const radius = 1.06, height = 2.18;
    const tumbler = rocksGlass(radius, height, 0.36);
    const at = [x, 0.001, z];
    return [
        solid(name + 'Glass', {at, shape: tumbler.shape, material: crystal}),
        solid(name + 'Ice', {
            at,
            shape: ice,
            material: glass({ior: 1.31, absorb: [0.04, 0.018, 0.01], roughness: 0.04}),
        }),
        solid(name, {
            at,
            shape: tumbler.pour(level).subtract(ice),
            material: glass({ior: 1.36, absorb: glsl`${strength}*vec3(${negroniColor})`}),
        }),
    ];
}

// Warm reflections in the window behind the counter.
const lamps = pointCloudDistance('barLamps', [
    [-8, 1.65, -17], [-7.1, 1.1, -17], [-6.2, 0.8, -17],
    [-4.75, 0.72, -17], [-3.9, 1.12, -17], [-3, 1.75, -17],
    [0.1, 0.45, -17], [1.5, 0.6, -17], [3.9, 1.86, -17],
    [4.8, 1.64, -17], [5.8, 0.82, -17], [6.9, 0.5, -17],
]);
const glow = glsl`vec3(0.012, 0.044, 0.076)*exp(-0.24*p.y)
    + vec3(5., 2.05, 0.46)*exp(-36.*pow(${lamps}(p - vec3(0., 2.8, 0.)), 2.))`;
const backdrop = trace.quad('backdrop', {
    at: [0, 11, -17],
    u: [21, 0, 0], v: [0, 11, 0],
    material: gloss({diffuse: [0, 0, 0], gloss: 0, emit: glow}),
});

// The bottle shelf has a backlit amber face between two brass rails.
const brass = metal({specular: metals.brass, roughness: 0.28});
const rail = y => lib.box({halfSize: [19, 0.055, 0.08]}).round(0.025)
    .translate([0, y, -8]);
const plinth = lib.box({halfSize: [19, 0.74, 1.4]}).translate([0, 0.74, -9.5]);
const shelf = lib.box({halfSize: [19, 0.12, 1.55]}).round(0.05)
    .translate([0, 1.54, -9.5]);
const shelfLight = quadLight({
    name: 'shelfLight', at: [0, 0.87, -8.05],
    u: [19, 0, 0], v: [0, 0.51, 0],
    color: [1, 0.48, 0.2], power: 0.46,
});
const windowLight = quadLight({
    name: 'window', at: [-20.9, 6, -1],
    u: [0, 6, 0], v: [0, 0, 8],
    color: [0.46, 0.7, 1], power: 2.1,
});

const doorway = quadLight({
    name: 'doorway', at: [20.9, 8, -9],
    u: [0, 8, 0], v: [0, 0, 3],
    color: [1, 0.58, 0.29], power: 5,
});

const counter = walnut({
    point: glsl`p`, scale: 2.5, gloss: 0.2, roughness: 0.16, pigment: [0.34, 0.26, 0.22],
});

export default scene({
    objects: [
        solid('shelf', {shape: shelf.union(plinth), material: counter}),
        solid('rails', {shape: rail(0.32).union(rail(1.38)), material: brass}),
        ...negroni('negroni', 0, 0),
        bottle('vermouth', -3.1, -4.4, {
            baseRadius: 0.78, baseHeight: 2.2, neckRadius: 0.2, neckHeight: 1.75,
            fill: 0.32, tint: [0.025, 0.035, 0.06], absorb: [0.26, 0.85, 1.4],
        }),
        bottle('gin', 4.35, -9.4, {
            baseRadius: 0.82, baseHeight: 1.75, neckRadius: 0.24, neckHeight: 1.2,
            fill: 0.45, tint: [0.22, 0.06, 0.05], absorb: [0.04, 0.02, 0.01],
        }).translate([0, 1.71, 0]),
    ],
    lights: [backdrop, shelfLight, windowLight, doorway],
    environment: barRoom(0.24, counter),
    march: {epsilon: 0.0001},
});
