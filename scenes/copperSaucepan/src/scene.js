import {scene, solid, profile, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {metal, metals, glass, slate, quadLight} from '../../../js/presets/index.js';

// A tinned copper pan and a glass jug on the kitchen counter.

const beating = knob('beating', {
    label: 'Hammer depth',
    min: 0,
    max: 0.026,
    step: 0.001,
    value: 0.009,
});
const shine = knob('shine', {
    label: 'Copper roughness',
    min: 0.04,
    max: 0.4,
    value: 0.15,
});
const copper = metal({specular: [0.96, 0.395, 0.206], roughness: shine, gloss: 0.96});
const tin = metal({specular: [0.73, 0.715, 0.68], roughness: 0.27});
const brass = metal({specular: metals.brass, roughness: 0.21});
const iron = metal({
    specular: glsl`vec3(0.085, 0.073, 0.068)*(0.64 + fbm(52.*q))`,
    roughness: 0.36,
});

// Hollow the hammered blank last, leaving a smooth lining and rolled rim.
const outside = profile.box({halfSize: [1.43, 0.71], rounding: 0.16})
    .translate([0, 0.71])
    .union(profile.box({halfSize: [1.43, 0.13], rounding: 0.028}).translate([0, 1.29]))
    .revolve()
    .hammer({scale: 0.185, depth: beating, seed: 2.75});
const rim = profile.circle({radius: 0.058}).translate([1.412, 1.425]).revolve();
const well = profile.box({halfSize: [1.35, 0.86], rounding: 0.15})
    .translate([0, 0.967])
    .revolve();
const pan = outside.union(rim, {blend: 0.022}).subtract(well, {blend: 0.018});
const pot = {at: [-1.13, 0.001, -0.36], rotate: {axis: [0, 1, 0], angle: 38}};

// The mounting plate follows the outside of the pan. The two heads
// of each rivet stand proud of the lining and of the brass plate.
const plate = profile.box({halfSize: [0.037, 0.227], rounding: 0.025})
    .bend({radius: 1.447, angle: 29})
    .translate([0, 1.04, 0]);
const rivets = lib.ball({radius: 0.085})
    .scale([0.58, 1, 1])
    .translate([1.316, 1.05, 0.245])
    .union(lib.ball({radius: 0.082}).scale([0.64, 1, 1]).translate([1.452, 1.05, 0.245]))
    .mirror('z');
const tang = lib.capsule({a: [1.52, 1.067, 0], b: [2.04, 1.225, 0], radius: 0.14});
const grip = lib.capsule({a: [0, 0, 0], b: [2.54, 0, 0], radius: 0.153})
    .union(lib.ball({radius: 0.205}).translate([2.54, 0, 0]), {blend: 0.14})
    .scale([1, 0.6, 1])
    .subtract(
        lib.cylinder({radius: 0.095, halfHeight: 0.4, rounding: 0}).translate([2.54, 0, 0]),
        {blend: 0.024},
    )
    .rotate([0, 0, 1], 10)
    .translate([2.02, 1.22, 0]);

// Form the spout in the blank and its cavity before cutting the open lip.
function jugBlank(inset){
    const body = lib.cylinder({radius: 0.74 - inset, halfHeight: 0.935, rounding: 0.065})
        .translate([0, 0.935 + 1.45*inset, 0]);
    const spout = lib.box({halfSize: [0.104 - inset, 0.42, 0.128 - inset]})
        .round(0.106)
        .rotate([0, 0, 1], 34)
        .translate([-0.755, 1.56, 0]);
    return body.union(spout, {blend: 0.135});
}

const ear = profile.arc({radius: 0.452, halfAngle: 99})
    .round(0.088)
    .extrude(0.102, {rounding: 0.068})
    .translate([0.755, 0.83, 0]);
const jug = jugBlank(0)
    .intersect(lib.halfSpace({normal: [0, 1, 0]}).translate([0, 1.56, 0]), {blend: 0.043})
    .union(ear, {blend: 0.072})
    .subtract(jugBlank(0.061), {blend: 0.043});

export default scene({
    objects: [
        solid('pan', {
            ...pot,
            shape: pan,
            material: copper
                .where(glsl`q.y > 1.46`, tin)
                .where(glsl`length(q.xz) < 1.353 && q.y > 0.084`, tin),
        }),
        solid('plate', {
            ...pot,
            shape: plate.union(tang),
            material: brass,
        }),
        solid('rivets', {
            ...pot,
            shape: rivets,
            material: brass,
        }),
        solid('handle', {
            ...pot,
            shape: grip,
            material: iron,
        }),
        solid('jug', {
            at: [1.48, 0.001, 0.68],
            rotate: {axis: [0, 1, 0], angle: -12},
            shape: jug,
            material: glass({ior: 1.51, absorb: [0.14, 0.035, 0.072]}),
        }),
    ],
    lights: [
        quadLight({
            name: 'window',
            at: [-4.5, 3.5, 1.5],
            u: [0, 2.6, 0],
            v: [0, 0, 1.15],
            power: 5.5,
            color: [1, 0.9, 0.78],
        }),
        quadLight({
            name: 'strip',
            at: [5, 2.4, 2],
            u: [0, 2.1, 0],
            v: [0, 0, 0.48],
            power: 5,
        }),
        quadLight({
            name: 'rim',
            at: [1.5, 5, -4],
            u: [2, 0, 0],
            v: [0, 0, 0.65],
            power: 6,
            color: [0.78, 0.89, 1],
        }),
    ],
    environment: trace.halfSpace('counter', {
        normal: [0, 1, 0],
        material: slate({
            point: glsl`q.xzy`,
            scale: 3,
            contrast: 0.62,
            gloss: 0.07,
            roughness: 0.27,
        }),
    }),
    sky: {type: 'gradient', top: [0.46, 0.52, 0.61], bottom: [0.045, 0.035, 0.032]},
    march: {epsilon: 0.0001},
});
