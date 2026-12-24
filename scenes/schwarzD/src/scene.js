import {scene, solid, lib, varieties, knob} from '../../../js/scenegen/index.js';
import {walnut, slate, windowRoom} from '../../../js/presets/index.js';

const level = knob('level', {
    label: 'Level',
    min: -0.45,
    max: 0.45,
    value: 0,
});
const block = lib.box({halfSize: [1.2, 1.2, 1.2]}).round(0.055);

export default scene({
    objects: [
        solid('schwarzD', {
            at: [0, 1.2, 0],
            // Scale the 2π period to 1.2 so two cells span the box.
            shape: varieties.schwarzD({level})
                .scale(0.6 / Math.PI)
                .translate([0.15, 0.15, 0.15])
                .intersect(block, {blend: 0.02}),
            rotate: {axis: [0, 1, 0], angle: 32},
            material: walnut({scale: 1.4, roughness: 0.26}),
        }),
    ],
    environment: windowRoom({table: slate({scale: 1.2}), size: 1.6, power: 11}),
    march: {epsilon: 0.00005, maxSteps: 640},
});
