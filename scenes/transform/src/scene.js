import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, metal, gloss} from '../../../js/presets/index.js';

// A rotated, unevenly scaled metal ball, and a grid of beads made by repeating one ball.

const spin = knob('spin', {
    label: 'Body Spin',
    min: 0,
    max: 360,
    step: 1,
    value: 35,
});
const bodyRough = knob('bodyRough', {
    label: 'Body Roughness',
    min: 0,
    max: 0.25,
    step: 0.0001,
    value: 0.0016,
});

// The body is a unit sphere scaled along each axis, then rotated, then placed.
const bodyRadius = 1;
const bodyScale = [1.5, 0.65, 1];

// The lattice is a 5 x 1 x 3 grid of beads resting on the floor at y = -1.
const beadRadius = 0.32;
const spacing = 1;
const limit = [2, 0, 1];
const latticeHalf = limit.map(l => spacing*l + beadRadius);

export default scene({
    objects: [
        solid('body', {
            at: [-1, 1.2, -1.2],
            scale: bodyScale,
            rotate: {axis: [0.25, 1, 0.15], angle: spin},
            shape: lib.ball({radius: bodyRadius}),
            // A sphere of the largest semi-axis encloses the body whatever the rotation.
            bound: glsl`ballDistance(q, ${{maxSemiAxis: bodyRadius*Math.max(...bodyScale)}})`,
            material: metal({specular: [0.92, 0.8, 0.52], roughness: bodyRough}),
        }),
        solid('beads', {
            at: [2.6, -0.68, 0.5],
            shape: lib.ball({radius: beadRadius}).repeat({spacing, limit}),
            // One box over the whole lattice: the outermost cell center plus a bead radius.
            bound: glsl`boxDistance(q, ${{latticeHalf}})`,
            material: gloss({diffuse: [0.78, 0.26, 0.22], gloss: 0.1, roughness: 0.04}),
        }),
    ],
    lights: [
        sphereLight({at: [-7, 4, 2], radius: 1.5, color: [0.9, 0.9, 0.9], power: 100}),
    ],
    environment: room({center: [-5.75, 6.5, -5], half: [14.25, 7.5, 15]}),
});
