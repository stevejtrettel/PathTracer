import {scene, solid, group, profile, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, gloss, metal, light, quadLight, sphereLight} from '../../../js/presets/index.js';
import {barRoom, bottle, gin, campari, vermouth} from '../../shared/bar/bar.js';

// The bar of 2 January 2021, when carbon-filament bulbs were hung over it.
// Two lamps hang on cloth flex above a Negroni and the three bottles.

const glowKnob = knob('filamentPower', {
    label: 'Filament glow',
    min: 0,
    max: 250,
    step: 1,
    value: 90,
});
const tarnish = knob('tarnish', {
    label: 'Tarnish',
    min: 0,
    max: 1,
    value: 0.55,
});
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


// --- lamps ---

// A lamp is drawn with the middle of its globe at the origin and its
// socket above, so it hangs the right way up. Drawings are [radius, height].
const wire = (a, b, radius) => lib.capsule({a, b, radius});
const collar = (y, r, h, rounding) => profile.box({halfSize: [r, h], rounding}).translate([0, y]);

// A round globe flows into a tapered shoulder and a narrow neck, and
// comes to a small pip at the bottom where the glass was sealed.
const globe = profile.circle({radius: 0.87})
    .union(profile.circle({radius: 0.45}).translate([0, 0.91]), {blend: 0.43})
    .union(collar(1.23, 0.355, 0.289, 0.06), {blend: 0.19})
    .union(profile.circle({radius: 0.057}).translate([0, -0.885]), {blend: 0.062})
    .revolve()
    .shell({inward: 0.018, outward: 0});

// The filament zigzags between two rings of supports: one span,
// mirrored to make a V, and the V copied five times round the stem.
const spans = 5;
const low = [0.31, -0.47, 0];
const high = [0.245*Math.cos(Math.PI/spans), 0.91, 0.245*Math.sin(Math.PI/spans)];
const filament = wire(low, high, 0.011).mirror('z').radial(spans);
const supports = wire([0, -0.47, 0], low, 0.009)
    .union(wire([0, 0.91, 0], high, 0.009))
    .mirror('z')
    .radial(spans);
const stem = wire([0, -0.48, 0], [0, 1.35, 0], 0.035)
    .union(wire([0, 0.94, 0], [0, 1.391, 0], 0.108), {blend: 0.085})
    .union(lib.ball({radius: 0.075}).translate([0, -0.47, 0]));

// The brass socket is a stack of turned collars with a knurled grip.
const grip = collar(1.91, 0.455, 0.19, 0.012)
    .revolve()
    .flute({direction: [0, 1, 0], spacing: 0.038, depth: 0.006});
const socket = collar(1.91, 0.445, 0.39, 0.038)
    .union(collar(1.60, 0.488, 0.071, 0.02))
    .union(collar(1.72, 0.458, 0.022, 0.009))
    .union(collar(2.10, 0.458, 0.022, 0.009))
    .union(collar(2.22, 0.49, 0.075, 0.025))
    .union(collar(2.31, 0.36, 0.106, 0.08))
    .union(collar(2.45, 0.19, 0.12, 0.032))
    .union(collar(2.63, 0.115, 0.10, 0.023))
    .revolve()
    .union(grip);
const socketTop = 2.73;
const ceiling = 22;

const brass = metal({
    specular: glsl`mix(vec3(0.92, 0.57, 0.20), vec3(0.17, 0.075, 0.025), ${tarnish}*fbm(9.*q))`,
    roughness: glsl`0.12 + 0.24*${tarnish}*fbm(54.*q)`,
});
const bronze = metal({specular: [0.49, 0.24, 0.084], roughness: 0.29});
const cloth = gloss({
    diffuse: glsl`vec3(0.135, 0.056, 0.018)*(0.18 + fbm(152.*q))`,
    gloss: 0.035,
    roughness: 0.55,
});

// The parts of one lamp, and the flex that runs from it up to the ceiling.
const lamp = group('lamp', [
    solid('filament', {shape: filament, material: light({emit: glsl`${glowKnob}*vec3(1., 0.3, 0.05)`})}),
    solid('spokes', {shape: supports, material: bronze}),
    solid('stem', {shape: stem, material: glass({ior: 1.47, absorb: [0.025, 0.12, 0.23]})}),
    solid('bulb', {shape: globe, material: glass({ior: 1.49, absorb: [0.35, 3.6, 8.8]})}),
    solid('socket', {shape: socket, material: brass.where(glsl`q.y > 1.7 && q.y < 2.12`, bronze)}),
]);
function hang(name, [x, y, z], turn, size = 1){
    const top = y + size*socketTop;
    return [
        group(name, [lamp]).scale(size).rotateY(turn).translate([x, y, z]),
        solid(name + 'Flex', {
            at: [x, (ceiling + top)/2, z],
            shape: lib.cylinder({radius: 0.06, halfHeight: (ceiling - top)/2 + 0.05, rounding: 0}),
            material: cloth,
        }),
    ];
}


// What the Negroni absorbs, per unit of depth: nearly all the blue and
// most of the green, which leaves a deep orange red.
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

// One large cube of ice. Melting rounds it off, and it floats with
// its top a little clear of the drink.
const level = 1.5;
const blank = lib.box({halfSize: [0.46, 0.46, 0.46]}).round(0.12);
const cube = (seed, lean, yaw, y) => blank
    .weather({scale: 0.36, depth: melt, layers: 0, seed})
    .rotateZ(lean)
    .rotateY(yaw)
    .translate([0, y, 0]);
const ice = cube(0.4, 9, 28, level - 0.36);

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
    const radius = 1.0, height = 2.2;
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

function pale(name, x, z){
    const tumbler = tallGlass(0.5, 1.6, 0.4);
    const at = [x, 0.001, z];
    return [
        solid(name + 'Glass', {at, shape: tumbler.shape, material: crystal}),
        solid(name, {
            at,
            shape: tumbler.pour(1.2),
            material: glass({ior: 1.34, absorb: [0.05, 0.02, 0]}),
        }),
    ];
}

export default scene({
    objects: [
        ...negroni('negroni', 2, -3),
        ...pale('shot', 10, -3),
        bottle('gin', 6, -4.5, gin),
        bottle('campari', 3, -9, campari),
        bottle('vermouth', 8, -8, vermouth),
        ...hang('right', [9, 6.4, -2], 20),
        ...hang('left', [-1, 5.4, -6], 65, 1.4),
    ],
    lights: [
        // The filaments are too thin to light the bar by themselves. A
        // warm panel on each side stands in for the rest of the room.
        quadLight({
            name: 'amber', at: [18, 5, -6],
            u: [0, 4.8, 0], v: [0, 0, 2],
            power: 6, color: [1, 0.53, 0.24],
        }),
        quadLight({name: 'strip', at: [-9, 5, -4], u: [0, 4.8, 0], v: [0, 0, 2], power: 3}),
        sphereLight({name: 'overhead', at: [0, 17, -5], radius: 3, color: [1, 0.64, 0.37], power: 3}),
    ],
    environment: barRoom(0.3),
    march: {epsilon: 0.0001},
});
