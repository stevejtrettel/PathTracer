import {scene, solid, trace, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {
    hyperbolicTiling, matte, slate, metal, metals, quadLight, sphereLight,
} from '../../../js/presets/index.js';

const width = knob('width', {
    label: 'Bronze half-width',
    min: 0.004,
    max: 0.035,
    value: 0.015,
    step: 0.001,
});
const shift = knob('shift', {
    label: 'Hyperbolic translation',
    min: -1.5,
    max: 1.5,
    value: 0,
});
const height = 2.85;

// Put the pi/7 corner at the center of the disk.
const lattice = hyperbolicTiling([7, 3, 2], {
    faces: false,
    edges: width,
    vertices: 0.028,
    depth: 0.003,
    relief: 0.0009,
    slide: shift,
}).scale(1.55);
const bronze = metal({
    specular: glsl`vec3(0.59, 0.275, 0.092)*(0.66 + 0.48*fbm(22.0*q))`,
    roughness: 0.28,
    gloss: 0.72,
});
const trim = metal({specular: metals.bronze, roughness: 0.19, gloss: 0.88});
const wall = lib.box({halfSize: [12, 8, 0.16]})
    .subtract(lib.cylinder({radius: 1.55, halfHeight: 0.5, rounding: 0}).rotateX(90))
    .round(0.012);
const plaster = matte({
    diffuse: glsl`vec3(0.24, 0.216, 0.19)*(0.94 + 0.12*fbm(1.8*q))`,
});
const floor = slate({
    point: glsl`q.xzy`,
    scale: 1.65,
    contrast: 0.48,
    layers: 14,
    textured: true,
    bump: 0.00065,
    roughness: 0.21,
    gloss: 0.07,
});

export default scene({
    objects: [
        solid('wall', {
            at: [0, height, -0.13],
            shape: wall,
            material: plaster,
        }),
        solid('screen', {
            at: [0, height, 0],
            shape: lattice,
            material: bronze,
        }),
        solid('rim', {
            at: [0, height, 0.024],
            shape: lib.torus({ringRadius: 1.55, tubeRadius: 0.045}),
            material: trim,
        }),
        solid('bead', {
            at: [0, height, 0.04],
            shape: lib.torus({ringRadius: 1.66, tubeRadius: 0.014}),
            material: bronze,
        }),
    ],
    lights: [
        quadLight({
            name: 'wash',
            at: [1.1, 6.4, 0.82],
            u: [1.1, 0, 0],
            v: [0, 0, 0.65],
            power: 3.6,
            color: [1, 0.68, 0.4],
        }),
        sphereLight({
            name: 'sun',
            at: [-13, 21, -16],
            radius: 0.057,
            power: 2950000,
            color: [1, 0.8, 0.55],
        }),
    ],
    environment: [
        trace.halfSpace('paving', {normal: [0, 1, 0], material: floor}),
        trace.box('returnWall', {at: [5.6, 6, 8], halfSize: [0.2, 6, 8], material: plaster}),
    ],
    sky: {type: 'gradient', top: [0.45, 0.55, 0.73], bottom: [0.068, 0.083, 0.11]},
    march: {epsilon: 0.000025, normalEpsilon: 0.00005, maxSteps: 460},
});
