import {solid, profile, lib, trace, knob} from '../../../js/scenegen/index.js';
import {
    subsurface, metal, gloss, marble, walnut, slate, quadLight,
} from '../../../js/presets/index.js';

// An opal reading lamp with a turned marble base and a brass pull chain.
const power = knob('bulbPower', {
    label: 'Bulb power',
    min: 0,
    max: 60,
    value: 27,
});
const milk = knob('diffusion', {
    label: 'Mean free path',
    min: 0.005,
    max: 0.08,
    step: 0.001,
    value: 0.016,
});
const brass = metal({specular: [0.86, 0.559, 0.208], roughness: 0.2});
const dark = gloss({diffuse: [0.022, 0.012, 0.008], roughness: 0.42});
const axis = -0.34;
const at = [axis, 0, 0];
const collar = (r, y, h, rounding) => profile.box({
    halfSize: [r, h],
    rounding,
}).translate([0, y]);
const bead = (r, y, radius) => profile.circle({radius}).translate([r, y]);

const base = collar(0.797, 0.141, 0.116, 0.064)
    .union(collar(0.684, 0.25, 0.064, 0.053), {blend: 0.065})
    .revolve();
const stem = collar(0.736, 0.025, 0.024, 0.014)
    .union(bead(0.795, 0.137, 0.013))
    .union(collar(0.381, 0.329, 0.026, 0.016))
    .union(collar(0.241, 0.38, 0.043, 0.024), {blend: 0.059})
    .union(collar(0.113, 1.154, 0.79, 0.022), {blend: 0.144})
    .union(bead(0.117, 0.599, 0.017))
    .union(bead(0.117, 1.598, 0.017))
    .union(collar(0.214, 1.866, 0.135, 0.036), {blend: 0.08})
    .union(collar(0.245, 1.935, 0.032, 0.014))
    .revolve();

// Revolve a single arc for a thin hollow shade with a soft lower edge.
// The sphere inside lights both the opal glass and the pool below it.
const height = 2.29, radius = 1.33, squash = 0.81;
const lip = radius*Math.cos(11*Math.PI/180);
const bottom = height - squash*radius*Math.sin(11*Math.PI/180);
const shade = profile.arc({radius, halfAngle: 51})
    .rotate(40)
    .round(0.018)
    .revolve()
    .scale([1, squash, 1]);

// A brass return inside the rim narrows the cone of direct light.
const opening = 0.68;
const hardware = bead(lip, bottom, 0.03)
    .union(profile.box({halfSize: [(lip - opening)/2, 0.014], rounding: 0.009})
        .translate([(lip + opening)/2, bottom]))
    .union(collar(0.151, height + squash*radius + 0.013, 0.021, 0.014))
    .union(collar(0.07, height + squash*radius + 0.058, 0.038, 0.013))
    .revolve();
const braces = lib.capsule({a: [0.191, 1.922, 0], b: [lip, bottom, 0], radius: 0.016})
    .radial(3);
const chain = lib.ball({radius: 0.018}).repeat({spacing: 0.052, limit: [0, 10, 0]})
    .union(lib.capsule({a: [0, -0.52, 0], b: [0, 0.53, 0], radius: 0.006}))
    .union(lib.ball({radius: 0.056}).scale([1, 1.55, 1]).translate([0, -0.59, 0]));
const cord = lib.capsule({a: [0.45, 0.038, 0], b: [1.45, 0.038, 0], radius: 0.037})
    .union(profile.circle({radius: 0.037}).bend({radius: 0.69, angle: 90})
        .rotate([0, 1, 0], -45).translate([1.45, 0.038, -0.69]))
    .union(profile.circle({radius: 0.037}).bend({radius: 0.97, angle: 90})
        .rotate([0, 1, 0], 135).translate([3.11, 0.038, -0.69]))
    .union(lib.capsule({a: [3.11, 0.038, -1.66], b: [36, 0.038, -1.66], radius: 0.037}));

// The bulb inside the shade, for the scenes that add it as a light.
export const bulb = {
    at: [axis, 2.67, 0],
    radius: 0.46,
    color: [1, 0.545, 0.235],
    power,
};

export const fixture = {
    objects: [
        solid('base', {
            at,
            shape: base,
            material: marble({
                scale: 0.92,
                pigment: [1, 0.94, 0.83],
                width: 0.022,
                folding: 0.68,
                roughness: 0.21,
            }),
        }),
        solid('standard', {
            at,
            shape: stem,
            material: brass,
        }),
        solid('shade', {
            at: [axis, height, 0],
            shape: shade,
            material: subsurface({
                ior: 1.46,
                tint: [1, 0.95, 0.84],
                depth: 0.08,
                meanFreePath: milk,
                roughness: 0.19,
            }),
        }),
        solid('trim', {
            at,
            shape: hardware.union(braces),
            material: brass,
        }),
        solid('pull', {
            at: [axis + 0.724, 1.479, 0],
            shape: chain,
            material: brass,
        }),
        solid('lead', {
            at,
            shape: cord,
            material: dark,
        }),
        solid('wall', {
            at: [0, 0, -3.6],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: slate({pigment: [0.43, 1.12, 1.34], contrast: 0.36, scale: 3}),
        }),
    ],
    lights: [
        // Distant strips give the brass long highlights without flooding the desk.
        quadLight({
            name: 'window',
            at: [-22, 7.4, 10],
            u: [0, 7.2, 0],
            v: [0, 0, 3.6],
            power: 1.55,
            color: [0.57, 0.73, 1],
        }),
        quadLight({
            name: 'strip',
            at: [22, 7.4, 9],
            u: [0, 7.2, 0],
            v: [0, 0, 2],
            power: 0.95,
            color: [1, 0.79, 0.52],
        }),
    ],
    environment: trace.halfSpace('desk', {
        normal: [0, 1, 0],
        material: walnut({
            scale: 2.3,
            figure: 0.47,
            pigment: [1.22, 1.6, 1.82],
            gloss: 0.023,
            roughness: 0.59,
        }),
    }),
    sky: {type: 'gradient', top: [0.057, 0.071, 0.12], bottom: [0.014, 0.01, 0.018]},
    march: {interior: 'march', epsilon: 0.00008},
};
