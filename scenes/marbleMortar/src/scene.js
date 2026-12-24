import {trace, scene, solid, profile, glsl, knob} from '../../../js/scenegen/index.js';
import {marble, slate, quadLight} from '../../../js/presets/index.js';

const veins = knob('veins', {
    label: 'Vein width',
    min: 0.004,
    max: 0.07,
    step: 0.001,
    value: 0.024,
});
const polish = knob('polish', {
    label: 'Polished roughness',
    min: 0.04,
    max: 0.45,
    value: 0.13,
});

// A turned mortar with a polished exterior and a honed grinding surface.
const rim = 1.5;
const inside = 1.045;
const body = profile.circle({radius: 1.33})
    .translate([0, rim])
    .intersect(profile.box({halfSize: [1.5, rim]}), {blend: 0.085});
const hollow = profile.circle({radius: inside}).translate([0, rim]);
const base = profile.box({halfSize: [0.805, 0.145], rounding: 0.055}).translate([0, 0.145]);
const neck = profile.box({halfSize: [0.68, 0.14], rounding: 0.06}).translate([0, 0.31]);
const mortar = body.subtract(hollow, {blend: 0.065})
    .union(neck, {blend: 0.115})
    .union(base, {blend: 0.035})
    .revolve();

// The grinding head rests on the spherical wall. The shaft leans on
// the rounded lip. Resolve the head center along and across the shaft.
const head = 0.33;
const shaft = 0.205;
const tilt = 50;
const a = tilt * Math.PI / 180;
// Allow 0.021 for the rounded lip and leave a small gap at each contact.
const across = inside * Math.cos(a) + 0.021 - shaft - 0.002;
const along = Math.sqrt((inside - head - 0.001) ** 2 - across ** 2);
const seat = [
    across*Math.cos(a) - along*Math.sin(a),
    rim - across*Math.sin(a) - along*Math.cos(a),
    0,
];
const pestle = profile.circle({radius: head})
    .union(profile.segment({a: [0, 0], b: [0, 2.57]}).round(shaft), {blend: 0.14})
    .union(profile.circle({radius: 0.227}).translate([0, 2.61]), {blend: 0.06})
    .revolve();

const stone = {scale: 1.58, width: veins, folding: 0.53};

export default scene({
    objects: [
        solid('mortar', {
            at: [-0.32, 0.001, 0],
            shape: mortar,
            material: marble({
                ...stone,
                offset: [0.15, 0, 0],
                roughness: glsl`length(q - vec3(0, 1.5, 0)) < 1.07 ? 0.58 : ${polish}`,
            }),
        }),
        solid('pestle', {
            at: [seat[0] - 0.32, seat[1] + 0.001, 0],
            rotate: {axis: [0, 0, 1], angle: -tilt},
            shape: pestle,
            material: marble({
                ...stone,
                offset: [-0.54, 0.38, 0],
                roughness: glsl`mix(0.54, ${polish}, smoothstep(0.14, 0.36, q.y))`,
            }),
        }),
    ],
    lights: [
        quadLight({
            name: 'fill',
            at: [3, 2.5, 4],
            u: [1.2, 0, 0],
            v: [0, 1.5, 0],
            power: 0.88,
        }),
        quadLight({
            name: 'window',
            at: [-3.6, 4, 0.6],
            u: [0, 1.9, 0],
            v: [0, 0, 1.3],
            power: 4.6,
            color: [1, 0.91, 0.8],
        }),
        quadLight({
            name: 'edge',
            at: [2, 4.5, -3.2],
            u: [1.6, 0, 0],
            v: [0, 0, 0.48],
            power: 6,
            color: [0.78, 0.88, 1],
        }),
    ],
    environment: trace.halfSpace('counter', {
        normal: [0, 1, 0],
        material: slate({point: glsl`q.xzy`, contrast: 0.55, scale: 2.7, roughness: 0.38}),
    }),
    sky: {type: 'gradient', top: [0.32, 0.36, 0.41], bottom: [0.028, 0.03, 0.04]},
    march: {epsilon: 0.00008},
});
