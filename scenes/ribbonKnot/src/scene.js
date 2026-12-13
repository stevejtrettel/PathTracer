// Three laps and one half-twist per lap make a knotted Möbius band.
import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {sphereLight, metal} from '../../../js/presets/index.js';

const halfTwists = knob('halfTwists', {
    label: 'Half twists per lap', type: 'int', min: -5, max: 5, step: 1, value: 1,
});
const halfWidth = knob('halfWidth', {
    label: 'Half width', min: 0.025, max: 0.105, step: 0.001, value: 0.098,
});
const thickness = knob('thickness', {
    label: 'Edge radius', min: 0.005, max: 0.022, step: 0.001, value: 0.018,
});

const ribbon = lib.ribbonKnot({
    ringRadius: 0.62, orbitRadius: 0.29, turns: 3, twists: 4,
    halfWidth, thickness, halfTwists,
});

export default scene({
    objects: [
        solid('ribbon', {
            shape: ribbon.rotate([0, 1, 0], -29).rotate([1, 0, 0], 66),
            material: metal({specular: [0.23, 0.742, 0.763], roughness: 0.22, gloss: 0.70}),
        }),
    ],
    sky: {type: 'gradient', top: [0.162, 0.201, 0.26], bottom: [0.046, 0.054, 0.076]},
    lights: [
        sphereLight({name: 'key', at: [-3.4, 6, 4.8], radius: 3.8, power: 4.6, color: [1, 0.93, 0.80]}),
        sphereLight({name: 'rim', at: [3.3, 5.6, -4.7], radius: 3.2, power: 7.7, color: [0.68, 0.83, 1]}),
        sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.4, power: 1.35, color: [0.72, 0.89, 1]}),
    ],
    march: {epsilon: 0.00008},
});
