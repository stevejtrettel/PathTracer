import {scene, solid, profile, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, gloss, quadLight, pointCloudDistance} from '../../../js/presets/index.js';
import {barRoom, winterLights, bottle} from '../../shared/bar/bar.js';

// The bar of 30 December 2020: a Negroni and a pale second drink in front
// of the gin, vermouth and Campari they were poured from. Every vessel
// stands where it stood then, with the counter at y = 0.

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

// What each drink absorbs, per unit of depth. Brown is the vermouth of the
// original. The Negroni takes out nearly all the blue and most of the
// green, which leaves a deep orange red.
const brown = [1 - 204/255, 1 - 142/255, 1 - 105/255];
const negroniColor = [0.22, 2.1, 3.4];


// --- glasses ---

// A straight glass drawn in [radius, height]: a tall rounded rectangle
// with a smaller one taken out of it, leaving a heavy base.
const wall = 0.07;
function tallGlass(radius, height, base){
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
    return {shape: outside.subtract(inside, {blend: 0.02}).revolve(), pour};
}
const crystal = glass({ior: 1.52, absorb: [0.03, 0.005, 0.02]});

// Two cubes of ice, one resting on the other. Melting rounds them off,
// and the top one stands a little clear of the drink.
const level = 2.0;
const blank = lib.box({halfSize: [0.4, 0.4, 0.4]}).round(0.1);
const cube = (seed, lean, yaw, y) => blank
    .weather({scale: 0.36, depth: melt, layers: 0, seed})
    .rotateZ(lean)
    .rotateY(yaw)
    .translate([0, y, 0]);
const ice = cube(0.4, 4, 20, 0.86).union(cube(2.7, 11, 62, level - 0.27));

// A wheel of orange sits on the rim. A slot lets the wall of the glass through.
const slice = 0.6;          // radius of the wheel
function orangeWheel(radius, height){
    return lib.cylinder({radius: slice, halfHeight: 0.045, rounding: 0.02})
        .rotateX(90)
        .subtract(lib.box({halfSize: [wall + 0.02, slice, 0.2]}).translate([0, -slice, 0]))
        .translate([radius - wall/2, height + 0.14, 0]);
}
// Rind, a ring of pith, and ten segments divided by pith. Here q is
// measured from the glass, so step back to the middle of the wheel.
function orangeFlesh(radius, height){
    const fromCenter = glsl`(q - vec3(${radius - wall/2}, ${height + 0.14}, 0.))`;
    const r = glsl`length(${fromCenter}.xy)`;
    const angle = glsl`atan(${fromCenter}.y, ${fromCenter}.x)`;
    const pith = gloss({diffuse: [0.9, 0.82, 0.6], gloss: 0.03, roughness: 0.5});
    const rind = gloss({
        diffuse: glsl`vec3(0.85, 0.3, 0.02)*(0.85 + 0.3*fbm(40.*q))`,
        gloss: 0.06,
        roughness: 0.3,
    });
    return gloss({
        diffuse: glsl`vec3(0.9, 0.42, 0.03)*(0.8 + 0.4*fbm(vec3(30.*${r}, 6.*${angle}, 0.)))`,
        gloss: 0.1,
        roughness: 0.18,
    })
        .where(glsl`abs(sin(5.*${angle})) < 0.07 || ${r} < 0.05`, pith)
        .where(glsl`${r} > ${slice - 0.09}`, pith)
        .where(glsl`${r} > ${slice - 0.05}`, rind);
}

// The glass is listed before what it holds, so it owns the wall they share.
function negroni(name, x, z){
    const radius = 0.75, height = 3;
    const tumbler = tallGlass(radius, height, 0.3);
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
        solid(name + 'Orange', {
            at,
            rotate: {axis: [0, 1, 0], angle: 115},
            shape: orangeWheel(radius, height),
            material: orangeFlesh(radius, height),
        }),
    ];
}

// The second drink is half a narrow glass of something pale.
function pale(name, x, z){
    const tumbler = tallGlass(0.5, 3, 0.4);
    const at = [x, 0.001, z];
    return [
        solid(name + 'Glass', {at, shape: tumbler.shape, material: crystal}),
        solid(name, {
            at,
            shape: tumbler.pour(1.7),
            material: glass({ior: 1.34, absorb: [0.05, 0.02, 0]}),
        }),
    ];
}

// A dim teal wall behind the bar with a string of small warm lamps.
// Out of focus, each lamp opens into a disc.
const lamps = pointCloudDistance('barLamps', [
    [-13, 5.2, -17], [-10.2, 6.1, -17], [-7.6, 5.5, -17], [-4.4, 6.6, -17],
    [-1.5, 6.0, -17], [5.2, 6.4, -17], [8.3, 5.4, -17], [11, 6.2, -17], [13.6, 5.3, -17],
]);
const glow = glsl`vec3(0.01, 0.075, 0.095)*(0.3 + 0.7*exp(-0.16*p.y))
    + vec3(6., 2.76, 0.57)*(1. - smoothstep(0.1, 0.13, ${lamps}(p)))`;
const backdrop = trace.quad('backdrop', {
    at: [0, 11, -17],
    u: [21, 0, 0],
    v: [0, 11, 0],
    material: gloss({diffuse: [0, 0, 0], gloss: 0, emit: glow}),
});

// Two lights the original did not have. A warm panel high behind the
// Negroni shines down through the drink, and a tall cool strip beside the
// camera draws a bright line down the side of every glass.
const studio = [
    quadLight({
        name: 'back', at: [1.5, 10.5, -5.5],
        u: [2.6, 0, 0], v: [0, 0, 0.9],
        color: [1, 0.72, 0.46], power: 16,
    }),
    quadLight({
        name: 'edge', at: [-6.5, 4.5, 2.5],
        u: [0, 3.4, 0], v: [0, 0, 0.5],
        color: [0.62, 0.84, 1], power: 9,
    }),
];

export default scene({
    objects: [
        ...negroni('negroni', 1.5, -2.5),
        ...pale('second', -6, -8),
        bottle('gin', 6, -6.5, {
            baseRadius: 1, baseHeight: 2.5, neckHeight: 1.75, fill: -0.12,
            tint: [0.025, 0.0125, 0], absorb: [0.03, 0.015, 0],
        }),
        bottle('vermouth', 0, -8, {
            baseRadius: 0.6, baseHeight: 2.5, neckRadius: 0.2, neckHeight: 1.75, fill: 0.84,
            tint: brown.map(b => 0.05*b), absorb: brown.map(b => 2*b),
        }),
        bottle('campari', 3, -11, {
            baseRadius: 0.75, baseHeight: 4.5, neckHeight: 1, fill: 0.555,
            tint: [0.006, 0.001, 0.001], absorb: [0.5, 2.5, 1.5],
        }),
    ],
    lights: [backdrop, ...winterLights(), ...studio],
    environment: barRoom(),
    march: {epsilon: 0.0001},
});
