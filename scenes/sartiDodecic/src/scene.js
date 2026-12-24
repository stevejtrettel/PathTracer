import {scene, surface, lib, varieties, knob} from '../../../js/scenegen/index.js';
import {gloss, marble, sphereLight} from '../../../js/presets/index.js';

const radius = knob('radius', {
    label: 'Outer radius',
    min: 1.5,
    max: 9,
    step: 0.05,
    value: 5,
});
const stone = marble({scale: 0.38, roughness: 0.22});
const ink = gloss({diffuse: [0.014, 0.16, 0.22], gloss: 0.12, roughness: 0.19});

export default scene({
    objects: [
        surface('dodecic', {
            shape: varieties.sarti12({view: 'affine'}),
            clip: lib.ball({radius}),
            front: stone,
            back: ink,
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-0.21, 0.29, 0.71], radius: 0.25,
            power: 15, color: [1, 0.81, 0.58]}),
        sphereLight({name: 'rim', at: [0.68, -0.33, 0.28], radius: 0.18,
            power: 14, color: [0.45, 0.76, 1]}),
    ],
    sky: {type: 'gradient', top: [0.12, 0.23, 0.37], bottom: [0.005, 0.012, 0.028]},
    march: {epsilon: 0.00008, maxSteps: 700},
});
