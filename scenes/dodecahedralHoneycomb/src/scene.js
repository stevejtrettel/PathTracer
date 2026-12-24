import {scene, solid, honeycomb, knob} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

const cut = knob('cut', {
    label: 'Ball radius',
    min: 0.68,
    max: 0.997,
    value: 0.994,
});
const edges = knob('edges', {
    label: 'Edge radius',
    min: 0.035,
    max: 0.26,
    value: 0.138,
});
const cells = honeycomb([5, 3, 4], {cut});

export default scene({
    objects: [
        solid('ribs', {
            shape: cells.skeleton({edges}),
            material: gloss({diffuse: [0.49, 0.46, 0.41], gloss: 0.08, roughness: 0.29}),
        }).rotateX(-103.28),
    ],
    lights: [
        sphereLight({name: 'key', at: [-0.38, 0.365, -0.12], radius: 0.09,
            power: 16, color: [1, 0.81, 0.58]}),
        sphereLight({
            name: 'side',
            at: [0.55, 0.13, -0.31],
            radius: 0.095,
            power: 12,
            color: [0.56, 0.76, 1],
        }),
        sphereLight({name: 'fill', at: [0.03, 0.09, 0.29], radius: 0.078,
            power: 2.2, color: [0.64, 0.81, 1]}),
    ],
    sky: {type: 'gradient', top: [0.19, 0.24, 0.38], bottom: [0.035, 0.045, 0.08]},
    march: {epsilon: 0.000009, normalEpsilon: 0.000018, maxSteps: 460},
});
