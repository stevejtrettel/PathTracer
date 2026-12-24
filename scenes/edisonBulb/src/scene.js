import {scene, solid, lib, trace, profile, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, metal, gloss, light, walnut, quadLight} from '../../../js/presets/index.js';

const power = knob('filamentPower', {
    label: 'Filament glow',
    min: 0,
    max: 90,
    step: 0.5,
    value: 10,
});
const tarnish = knob('tarnish', {
    label: 'Tarnish',
    min: 0,
    max: 1,
    value: 0.64,
});

const brass = metal({
    specular: glsl`mix(vec3(0.92, 0.57, 0.20), vec3(0.17, 0.075, 0.025), ${tarnish}*fbm(9.*q))`,
    roughness: glsl`0.12 + 0.24*${tarnish}*fbm(54.*q)`,
});
const bronze = metal({specular: [0.49, 0.24, 0.084], roughness: 0.29});
const clear = glass({ior: 1.47, absorb: [0.025, 0.12, 0.23]});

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
const filament = wire(low, high, 0.009).mirror('z').radial(spans);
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

// Tangency of the globe and the far rounded corner of the socket band.
const tilt = Math.asin((0.87 - 0.025)/Math.hypot(2.27, 0.465)) - Math.atan2(0.465, 2.27);
const pose = {
    at: [-1.04, 0.871, 0],
    rotate: {axis: [0, 0, 1], angle: -90 - tilt*180/Math.PI},
};

// The last part of the cable lies flat. A semicircle turns it back
// toward the left of the frame, then it curves away into the distance.
const cordRadius = 0.068;
const end = [
    pose.at[0] + socketTop * Math.cos(tilt),
    pose.at[1] - socketTop * Math.sin(tilt),
    0,
];
const y = cordRadius + 0.001;

// A cubic in the vertical plane leaves the socket along its axis and
// arrives tangent to the flat cable. Short capsules follow the curve.
const start = [2.45, y, 0];

function drape(t) {
    const u = 1 - t;
    return [
        end[0]*u**3 + 3*(end[0] + 0.3)*u*u*t + 3*(start[0] - 0.3)*u*t*t + start[0]*t**3,
        end[1]*u**3 + 3*(end[1] - 0.3*Math.tan(tilt))*u*u*t + y*(3*u*t*t + t**3),
        0,
    ];
}
let lead = wire(end, drape(0.2), cordRadius);
for (let i = 1; i < 5; ++i) {
    lead = lead.union(wire(drape(i/5), drape((i + 1)/5), cordRadius));
}
const flex = lead
    .union(profile.circle({radius: cordRadius})
        .bend({radius: 0.94, angle: 180})
        .translate([start[0], y, -0.94]))
    .union(wire([start[0], y, -1.88], [-1.75, y, -1.88], cordRadius))
    .union(profile.circle({radius: cordRadius})
        .bend({radius: 0.95, angle: 90})
        .rotate([0, 1, 0], -135)
        .translate([-1.75, y, -2.83]))
    .union(wire([-2.7, y, -2.83], [-2.7, y, -12], cordRadius));

export default scene({
    objects: [
        solid('filament', {
            ...pose,
            shape: filament,
            material: light({emit: glsl`${power}*vec3(1., 0.24, 0.032)`}),
        }),
        solid('spokes', {
            ...pose,
            shape: supports,
            material: bronze,
        }),
        solid('stem', {
            ...pose,
            shape: stem,
            material: clear,
        }),
        solid('bulb', {
            ...pose,
            shape: globe,
            material: glass({ior: 1.49, absorb: [0.35, 3.6, 8.8]}),
        }),
        solid('socket', {
            ...pose,
            shape: socket,
            material: brass.where(glsl`q.y > 1.7 && q.y < 2.12`, bronze),
        }),
        solid('cord', {
            shape: flex,
            material: gloss({
                diffuse: glsl`vec3(0.135, 0.056, 0.018)*(0.18 + fbm(152.*q))`,
                gloss: 0.035,
                roughness: 0.55,
            }),
        }),
    ],
    lights: [
        quadLight({
            name: 'glint',
            at: [-1.6, 4, -1.3],
            u: [1.25, 0, 0],
            v: [0, 0, 0.12],
            power: 3,
            color: [1, 0.89, 0.76],
        }),
        quadLight({
            name: 'softbox',
            at: [3.8, 3, 3.4],
            u: [1, 0, -1],
            v: [0, 1.65, 0],
            power: 2.7,
            color: [1, 0.77, 0.56],
        }),
        quadLight({
            name: 'window',
            at: [-3.8, 3, 1.6],
            u: [0, 1.7, 0],
            v: [0, 0, 0.32],
            power: 5.5,
            color: [1, 0.89, 0.74],
        }),
        quadLight({
            name: 'strip',
            at: [2.6, 4, -3.5],
            u: [1.7, 0, 0],
            v: [0, 0, 0.26],
            power: 3.2,
            color: [0.68, 0.82, 1],
        }),
    ],
    environment: trace.halfSpace('wood', {
        normal: [0, 1, 0],
        material: walnut({scale: 1.85, figure: 0.56, gloss: 0.11, roughness: 0.25}),
    }),
    sky: {type: 'gradient', top: [0.26, 0.31, 0.39], bottom: [0.009, 0.006, 0.004]},
    march: {epsilon: 0.00008},
});
