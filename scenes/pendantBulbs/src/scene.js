import {scene, solid, group, profile, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, gloss, metal, light, quadLight, sphereLight} from '../../../js/presets/index.js';
import {barRoom, bottle, gin, campari, vermouth} from '../../shared/bar/bar.js';

const power = knob('filamentPower', {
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

const wire = (a, b, radius) => lib.capsule({a, b, radius});
const collar = (y, r, h, rounding) => profile.box({
    halfSize: [r, h],
    rounding,
}).translate([0, y]);

// The globe is centered at the origin. The socket points up the y axis.
// The small pip at the bottom is where the glass was sealed.
const globe = profile.circle({radius: 0.87})
    .union(profile.circle({radius: 0.45}).translate([0, 0.91]), {blend: 0.43})
    .union(collar(1.23, 0.355, 0.289, 0.06), {blend: 0.19})
    .union(profile.circle({radius: 0.057}).translate([0, -0.885]), {blend: 0.062})
    .revolve()
    .shell({inward: 0.018, outward: 0});

// Mirror a single span into a V, then repeat it around the stem.
const spans = 5;
const low = [0.31, -0.47, 0];
const halfStep = Math.PI / spans;
const high = [0.245 * Math.cos(halfStep), 0.91, 0.245 * Math.sin(halfStep)];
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

const lamp = group('lamp', [
    solid('filament', {
        shape: filament,
        material: light({emit: glsl`${power}*vec3(1., 0.3, 0.05)`}),
    }),
    solid('spokes', {
        shape: supports,
        material: bronze,
    }),
    solid('stem', {
        shape: stem,
        material: glass({ior: 1.47, absorb: [0.025, 0.12, 0.23]}),
    }),
    solid('bulb', {
        shape: globe,
        material: glass({ior: 1.49, absorb: [0.35, 3.6, 8.8]}),
    }),
    solid('socket', {
        shape: socket,
        material: brass.where(glsl`q.y > 1.7 && q.y < 2.12`, bronze),
    }),
]);

// Scale the lamp first, then measure the cord from the socket to the ceiling.
function hang(name, [x, y, z], turn, size = 1) {
    const top = y + size*socketTop;
    return [
        group(name, [lamp]).scale(size).rotateY(turn).translate([x, y, z]),
        solid(name + 'Flex', {
            at: [x, (ceiling + top)/2, z],
            shape: lib.cylinder({
                radius: 0.06,
                halfHeight: (ceiling - top)/2 + 0.05,
                rounding: 0,
            }),
            material: cloth,
        }),
    ];
}

// Both the glass and the pour use the same inner wall.
function tallGlass(radius, height, base) {
    const wall = 0.07;
    const outside = profile.box({halfSize: [radius, height / 2], rounding: 0.1})
        .translate([0, height / 2]);
    const inside = profile.box({halfSize: [radius - wall, height / 2], rounding: 0.12})
        .translate([0, base + height / 2]);
    const shape = outside.subtract(inside, {blend: 0.02}).revolve();

    function pour(level) {
        // A narrow ring lifts the liquid where it meets the wall.
        const meniscus = profile.circle({radius: 0.04})
            .translate([radius - wall + 0.02, level]);
        const fill = profile.box({halfSize: [radius, level / 2]})
            .translate([0, level / 2])
            .union(meniscus, {blend: 0.045});
        return inside.intersect(fill).revolve();
    }

    return {shape, pour};
}

// The bitters absorb blue and green more strongly than red.
const negroniColor = [0.22, 2.1, 3.4];
const tumbler = tallGlass(1, 2.2, 0.3);
const shot = tallGlass(0.5, 1.6, 0.4);
const crystal = glass({ior: 1.52, absorb: [0.03, 0.005, 0.02]});

const level = 1.5;
const ice = lib.box({halfSize: [0.46, 0.46, 0.46]})
    .round(0.12)
    .weather({scale: 0.36, depth: melt, layers: 0, seed: 0.4})
    .rotateZ(9)
    .rotateY(28)
    .translate([0, level - 0.36, 0]);

const negroniAt = [2, 0.001, -3];
const shotAt = [10, 0.001, -3];

export default scene({
    objects: [
        // List the glass first so it owns the wall it shares with the drink.
        solid('negroniGlass', {
            at: negroniAt,
            shape: tumbler.shape,
            material: crystal,
        }),
        solid('negroniIce', {
            at: negroniAt,
            shape: ice,
            material: glass({ior: 1.31, absorb: [0.04, 0.018, 0.01], roughness: 0.04}),
        }),
        solid('negroni', {
            at: negroniAt,
            shape: tumbler.pour(level).subtract(ice),
            material: glass({ior: 1.36, absorb: glsl`${strength}*vec3(${negroniColor})`}),
        }),
        solid('shotGlass', {
            at: shotAt,
            shape: shot.shape,
            material: crystal,
        }),
        solid('shot', {
            at: shotAt,
            shape: shot.pour(1.2),
            material: glass({ior: 1.34, absorb: [0.05, 0.02, 0]}),
        }),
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
        sphereLight({
            name: 'overhead',
            at: [0, 17, -5],
            radius: 3,
            color: [1, 0.64, 0.37],
            power: 3,
        }),
    ],
    environment: barRoom(0.3),
    march: {epsilon: 0.0001},
});
