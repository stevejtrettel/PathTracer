import {scene, surface, lib, varieties, knob, glsl, solid} from '../../../js/scenegen/index.js';
import {lapis, portraitStudio, metal, metals, walnut} from '../../../js/presets/index.js';

const radius = knob('nodeRadius', {
    label: 'Gold radius',
    min: 0,
    max: 0.32,
    step: 0.005,
    value: 0.17,
});

// x² + y² + z² + 2xyz = 1 is singular at the four sign triples with xyz = -1.
const points = [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]];
const beads = points.map(at => lib.ball({radius}).translate(at))
    .reduce((a, b) => a.union(b));
const gold = metal({specular: metals.gold, gloss: 0.85, roughness: 0.14});
const rim = metal({specular: metals.gold, roughness: 0.22});
const paint = lapis({scale: 0.78, calcite: 0.075, flecks: 1.6, roughness: 0.18})
    .where(glsl`length(q) > 2.54`, rim);
const rotate = {axis: [0, 0, 1], angle: 45};

export default scene({
    objects: [
        solid('plinth', {
            at: [0, -2.49, 0],
            shape: lib.cylinder({radius: 1.54, halfHeight: 0.27, rounding: 0.018}),
            material: walnut({scale: 1.2, roughness: 0.22})
                .where(glsl`abs(q.y + 0.2) < 0.011`, rim),
        }),
        solid('beads', {
            shape: beads,
            material: gold,
            rotate,
        }),
        surface('cayley', {
            shape: varieties.cayleyNodalCubic({view: 'affine'}),
            clip: lib.ball({radius: 2.6}),
            rotate,
            front: paint,
            back: paint,
        }),
    ],
    environment: portraitStudio({
        size: 2.5, floor: -2.76, color: [0.32, 0.28, 0.24],
    }),
    march: {epsilon: 0.00006, maxSteps: 650},
});
