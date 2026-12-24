import {scene, solid, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {marble, slate, windowRoom} from '../../../js/presets/index.js';

// Three periods of the Schwarz P Fourier approximation along each edge.
// The plane x + y + z = cut removes the top corner nearest the camera.
const cut = knob('cut', {
    label: 'Diagonal cut',
    min: 0,
    max: 3.6,
    value: 1.82,
});
const level = knob('level', {
    label: 'Level',
    min: -0.55,
    max: 0.55,
    value: 0,
});
const n = 1/Math.sqrt(3);
const plane = lib.halfSpace({normal: [n, n, n]})
    .translate([0, cut, 0]);
const block = lib.box({halfSize: [1.2, 1.2, 1.2]}).round(0.024);
const stone = marble({scale: 1.65, width: 0.018, roughness: 0.28});
const section = glsl`q.x+q.y+q.z > ${cut}-0.018`;

export default scene({
    objects: [
        solid('schwarzP', {
            at: [0, 1.2, 0],
            rotate: {axis: [0, 1, 0], angle: -65},
            shape: varieties.schwarzP({level}).scale(0.4/Math.PI)
                .intersect(block, {blend: 0.008})
                .intersect(plane, {blend: 0.005}),
            material: stone.where(section, stone.with({roughness: 0.1})),
        }),
    ],
    environment: windowRoom({table: slate({scale: 1.4}), size: 1.6, power: 7, windowZ: 0.5}),
    march: {epsilon: 0.000035, maxSteps: 800},
});
