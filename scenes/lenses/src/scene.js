import {scene, solid, lib, trace, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss, matte, checker} from '../../../js/presets/index.js';

// Depth of field made visible. With the aperture open, the row of balls and a straight
// band across the floor stay sharp while nearer and farther balls soften.

// The row sits on the focus plane, 14 units ahead of the camera.
const ROW_Z = -6;
const colors = [
    [0.75, 0.25, 0.2],
    [0.8, 0.55, 0.2],
    [0.75, 0.7, 0.25],
    [0.35, 0.65, 0.3],
    [0.25, 0.55, 0.7],
    [0.35, 0.35, 0.75],
    [0.6, 0.3, 0.65],
];
const ROW_X = [-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2];
const row = colors.map((c, i) => solid(`ball${i}`, {
    at: [ROW_X[i], 0.7, ROW_Z],
    shape: lib.ball({radius: 0.7}),
    material: gloss({diffuse: c, gloss: 0.04, roughness: 0.04}),
}));

// A depth ladder down the middle, nearer and farther than the row.
const depths = [[-1.2, 3], [1.2, -1.5], [-1.2, -11], [1.2, -16]];
const ladder = depths.map(([x, z], i) => solid(`deep${i}`, {
    at: [x, 0.5, z],
    shape: lib.ball({radius: 0.5}),
    material: gloss({diffuse: [0.85, 0.85, 0.82], gloss: 0.04, roughness: 0.04}),
}));

export default scene({
    objects: [
        ...row,
        ...ladder,
    ],
    lights: [
        sphereLight({name: 'key', at: [-6, 10, 4], radius: 1.5, power: 160}),
    ],
    environment: [
        // A thin slab on the room's floor, with one-unit squares.
        trace.box('floor', {
            at: [0, -0.049, -6],
            halfSize: [16, 0.05, 22],
            material: matte({diffuse: glsl`${checker(glsl`q.xz`)} ? vec3(0.7) : vec3(0.1)`}),
        }),
        room({center: [0, 8, -6], half: [16, 8, 22], knobs: {roomLight: {value: 0.4}}}),
    ],
});
