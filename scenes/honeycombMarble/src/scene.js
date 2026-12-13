// Gold edges of the right-angled dodecahedral honeycomb in a glass Poincaré ball.
import {scene, solid, lib, honeycomb, knob} from '../../../js/scenegen/index.js';
import {metal, metals, glass, studio} from '../../../js/presets/index.js';

const tubeRadius = knob('tubeRadius', {
    label: 'Hyperbolic tube radius', min: 0.015, max: 0.14, step: 0.005, value: 0.035,
});
const cutRadius = knob('cutRadius', {
    label: 'Ball cutoff', min: 0.54, max: 0.96, step: 0.005, value: 0.825,
});
const glassIndex = knob('glassIndex', {
    label: 'Glass IOR', min: 1, max: 1.6, step: 0.01, value: 1.10,
});

const space = honeycomb([5, 3, 4], {cut: cutRadius});

export default scene({
    objects: [
        solid('edges', {
            nestedIn: 'marble',
            // The Coxeter frame is tilted 45° from the original dodecahedron.
            // Keep the same pentagonal face aimed at the camera.
            rotate: {axis: [1, 0, 0], angle: 45 + 16.34},
            shape: space.skeleton({edges: tubeRadius}),
            material: metal({specular: metals.gold, roughness: 0.08}),
        }),

        solid('marble', {
            shape: lib.ball({radius: 1}),
            material: glass({ior: glassIndex, absorb: [0.10, 0.035, 0.015]}),
        }),
    ],

    ...studio({floor: -1, color: [0.045, 0.084, 0.12]}),
    march: {epsilon: 0.00008},
});
