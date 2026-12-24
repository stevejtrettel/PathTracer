import {scene, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, portraitStudio} from '../../../js/presets/index.js';

// Shrinking the cell size puts more of each surface in the same ball.
const period = knob('period', {
    label: 'Period length',
    min: 0.52,
    max: 3.2,
    value: 1.08,
});
const trim = knob('trim', {
    label: 'Trim ends',
    type: 'bool',
    value: true,
});
const porcelain = gloss({diffuse: [0.83, 0.75, 0.6], gloss: 0.1, roughness: 0.17});
const copper = metal({specular: metals.copper, gloss: 0.72, roughness: 0.24});
const ball = lib.ball({radius: 1.25});
// Limit the unbounded directions to expose the necks in the center.
const slab = lib.box({halfSize: glsl`vec3(2.0, 2.0, ${trim} ? 0.34 : 1.5)`});
const tube = lib.cylinder({
    radius: glsl`${trim} ? 0.49 : 1.5`, halfHeight: 1.5, rounding: 0,
});

export default scene({
    objects: [
        surface('doublyPeriodic', {
            at: [-1.4, 0, 0],
            shape: varieties.scherkFirst().scale(1/(2*Math.PI)).scale(period)
                .rotate([0, 0, 1], 16).rotate([1, 0, 0], -20),
            clip: ball.intersect(slab.rotate([1, 0, 0], -20)),
            front: porcelain,
            back: copper,
        }),
        surface('singlyPeriodic', {
            at: [1.4, 0, 0],
            shape: varieties.scherkSecond().scale(1/(2*Math.PI)).scale(period)
                .rotate([0, 0, 1], 21).rotate([1, 0, 0], -68),
            clip: ball.intersect(tube.rotate([1, 0, 0], 22)),
            rotate: {axis: [0, 0, 1], angle: -35},
            front: porcelain,
            back: copper,
        }),
    ],
    environment: portraitStudio({size: 1.75, color: [0.024, 0.033, 0.05]}),
    march: {epsilon: 0.00005, maxSteps: 700},
});
