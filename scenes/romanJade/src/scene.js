import {scene, solid, surface, lib, varieties, knob} from '../../../js/scenegen/index.js';
import {gloss, windowRoom, metal, metals, glass, walnut} from '../../../js/presets/index.js';

const width = knob('seamWidth', {
    label: 'Gold radius',
    min: 0,
    max: 0.035,
    step: 0.001,
    value: 0.015,
});

// The three singular lines continue beyond the pinch points to the glass.
const radius = 0.84;
const rotate = {axis: [1, 2, 0], angle: 48};
const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    .map(dir => lib.line({point: [0, 0, 0], dir, radius: width}))
    .reduce((a, b) => a.union(b));
const gold = metal({specular: metals.gold, gloss: 0.76, roughness: 0.18});
const paint = gloss({diffuse: [0.31, 0.72, 0.64], gloss: 0.075, roughness: 0.28});

// The glass rests on the inner edge of the gold ring.
const center = [0, 0.065 + Math.sqrt((radius + 0.065)**2 - 0.34**2), 0];

export default scene({
    objects: [
        solid('cradle', {
            at: [0, 0.065, 0],
            shape: lib.torus({ringRadius: 0.34, tubeRadius: 0.065}),
            material: gold,
        }),
        solid('axes', {
            at: center,
            rotate,
            shape: axes.intersect(lib.ball({radius})),
            material: gold,
        }),
        surface('roman', {
            at: center,
            shape: varieties.romanSurface().scale(0.82),
            clip: lib.box({halfSize: [0.41, 0.41, 0.41]}),
            rotate,
            front: paint,
            back: paint,
        }),
        solid('crystal', {
            at: center,
            shape: lib.ball({radius}),
            material: glass({ior: 1.45, roughness: 0.008}),
        }),
    ],
    environment: windowRoom({
        table: walnut({scale: 1.4, roughness: 0.27}),
        windowZ: 1.5, power: 9,
    }),
    march: {epsilon: 0.00006, maxSteps: 650},
});
