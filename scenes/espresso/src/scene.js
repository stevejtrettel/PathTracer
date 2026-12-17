import {scene, solid, profile, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, walnut, windowRoom} from '../../../js/presets/index.js';

// A double espresso in a thick porcelain demitasse.

const ivory = gloss({diffuse: [0.92, 0.855, 0.71], gloss: 0.095, roughness: 0.105});
const cobalt = gloss({diffuse: [0.014, 0.054, 0.14], gloss: 0.09, roughness: 0.12});
const gold = metal({specular: metals.gold, roughness: 0.13});
const stroke = (a, b, r) => profile.segment({a, b}).round(r);

// The saucer has a level seat surrounded by a shallow sloping lip.
const dish = stroke([0, 0.08], [0.83, 0.08], 0.052)
    .union(stroke([0.83, 0.08], [1.72, 0.29], 0.052), {blend: 0.045})
    .union(profile.circle({radius: 0.044}).translate([0.64, 0.044]))
    .revolve();

const blank = profile.box({halfSize: [0.84, 0.96], rounding: 0.59})
    .translate([0, 1.04])
    .intersect(profile.box({halfSize: [1, 1.3]}), {blend: 0.088});
const foot = profile.box({halfSize: [0.068, 0.086], rounding: 0.018})
    .translate([0.414, 0.086]);
const cavity = profile.box({halfSize: [0.731, 0.84], rounding: 0.52})
    .translate([0, 1.095]);
const handle = profile.arc({radius: 0.306, halfAngle: 99})
    .round(0.083)
    .extrude(0.206, {rounding: 0.08})
    .scale([1, 1, 0.55])
    .translate([0.825, 0.79, 0]);
const cup = blank.union(foot, {blend: 0.028}).revolve()
    .union(handle, {blend: 0.08})
    .subtract(cavity.revolve(), {blend: 0.09});

// The opaque crema hides the liquid below. A narrow raised meniscus
// at the edge reflects the window.
const level = knob('level', {
    label: 'Coffee level',
    min: 0.82,
    max: 1.21,
    step: 0.005,
    value: 1.065,
});
const top = profile.box({halfSize: [1, 0.65]})
    .union(profile.circle({radius: 0.038}).translate([0.75, 0.65]), {blend: 0.04})
    .translate([0, glsl`${level} - 0.65`]);
const coffee = cavity.intersect(top).revolve();

const crema = glsl`
    vec3 espressoColor(vec3 q){
        vec2 p = q.xz;
        float r = length(p);
        p += vec2(0.17, -0.09);
        p = rot2(1.9*length(p) + 0.85*fbm(vec3(4.*p, 0.)))*p;
        float mottling = fbm(vec3(6.*p, 0.2)) + 0.37*fbm(vec3(55.*p, 1.));
        float ring = smoothstep(0.64, 0.728, r);
        float tone = smoothstep(0.35, 0.92, mottling + 0.17*ring);
        vec3 foam = mix(vec3(0.094, 0.022, 0.005), vec3(0.708, 0.326, 0.091), tone);
        float bubbles = worley(vec3(q.xz, 0.01), 34.);
        float pits = (1. - smoothstep(0.12, 0.20, bubbles))*(0.39 + 0.61*ring);
        return mix(foam, vec3(0.045, 0.011, 0.004), pits);
    }
`;

// A small silver spoon resting on the table at the bowl and the heel.
const scoop = profile.arc({radius: 0.34, halfAngle: 40})
    .rotate(-90)
    .translate([0, 0.353])
    .round(0.013)
    .revolve()
    .scale([1, 1, 1.48]);
const stem = lib.capsule({a: [0, 0.168, 0.31], b: [0, 0.065, 2.13], radius: 0.065})
    .union(lib.ball({radius: 0.105}).scale([1, 0.7, 1.9]).translate([0, 0.074, 2.15]), {blend: 0.035})
    .scale([1, 0.5, 1]);
const spoon = scoop.union(stem, {blend: 0.025});

// A scored roast bean, repeated at different angles.
const bean = lib.ball({radius: 1})
    .subtract(lib.capsule({a: [0, 0.99, -1], b: [0, 0.99, 1], radius: 0.145}), {blend: 0.09})
    .scale([0.087, 0.066, 0.133]);
const roast = gloss({
    diffuse: glsl`vec3(0.086, 0.024, 0.008)*(0.48 + fbm(51.*q))`,
    gloss: 0.065,
    roughness: 0.32,
});

const cupAt = [-0.29, 0.134, 0];

export default scene({
    objects: [
        solid('saucer', {
            at: [-0.29, 0.001, 0],
            shape: dish,
            material: ivory
                .where(glsl`abs(length(q.xz) - 1.59) < 0.025`, cobalt)
                .where(glsl`length(q.xz) > 1.749`, gold),
        }),
        solid('cup', {
            at: cupAt,
            shape: cup,
            rotate: {axis: [0, 1, 0], angle: -13},
            material: ivory
                .where(glsl`abs(q.y - 1.197) < 0.02 && abs(length(q.xz) - 0.84) < 0.012`, cobalt)
                .where(glsl`q.y > 1.275`, gold),
        }),
        solid('espresso', {
            at: cupAt,
            shape: coffee,
            material: gloss({diffuse: glsl`espressoColor(q)`, gloss: 0.048, roughness: 0.23}),
        }),
        solid('spoon', {
            at: [1.77, 0.001, -0.92],
            shape: spoon,
            rotate: {axis: [0, 1, 0], angle: 6},
            material: metal({specular: metals.silver, roughness: 0.105}),
        }),
        ...[[-2.13, 0.59, 43], [-1.96, 1.08, -28], [-2.31, 0.87, 78]].map(([x, z, angle], i) =>
            solid('bean' + i, {
                at: [x, 0.067, z],
                shape: bean,
                rotate: {axis: [0, 1, 0], angle},
                material: roast,
            })),
    ],
    ...windowRoom({
        table: walnut({scale: 1.27, figure: 0.32, gloss: 0.073, roughness: 0.415}),
        power: 5.85,
        fill: 2.3,
        windowZ: -2.18,
    }),
    glsl: [crema],
    march: {epsilon: 0.000075},
});
