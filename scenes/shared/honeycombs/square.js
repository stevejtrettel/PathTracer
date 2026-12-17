import {scene, solid, honeycomb, knob} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

const cut = knob('cut', {label: 'Lowest height', min: 0.005, max: 0.25, value: 0.024});
const edges = knob('edges', {label: 'Edge radius', min: 0.025, max: 0.19, value: 0.077});
const cells = honeycomb([4,4,3], {model: 'halfSpace', cut});

export const squareHoneycomb = scene({
    objects: [
        solid('arches', {
            shape: cells.skeleton({edges}),
            material: gloss({diffuse: [0.75, 0.67, 0.55], gloss: 0.055, roughness: 0.27}),
        }).rotateX(-90),
    ],
    lights: [
        sphereLight({name: 'sun', at: [-8, 3.5, -3], radius: 1.2, power: 109, color: [1, 0.85, 0.64]}),
    ],
    sky: {type: 'gradient', top: [0.28, 0.33, 0.42], bottom: [0.001, 0.002, 0.004]},
    march: {epsilon: 0.000032, normalEpsilon: 0.000064, maxSteps: 460},
});
