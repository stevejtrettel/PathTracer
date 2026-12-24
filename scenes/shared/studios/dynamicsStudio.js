import {scene} from '../../../js/scenegen/index.js';
import {sphereLight} from '../../../js/presets/index.js';

export function dynamicsStudio(object, glsl = []) {
    return scene({
        glsl,
        objects: [object],
        lights: [
            sphereLight({
                name: 'key',
                at: [0, -3, 6.5],
                radius: 2.1,
                power: 4.4,
                color: [1, 0.92, 0.8],
            }),
            sphereLight({
                name: 'rim',
                at: [-5, 0, 2.5],
                radius: 2,
                power: 4,
                color: [0.66, 0.84, 1],
            }),
            sphereLight({name: 'fill', at: [5, -1, 0.5], radius: 2.4, power: 2.5}),
        ],
        sky: {type: 'gradient', top: [0.2, 0.28, 0.42], bottom: [0.02, 0.033, 0.06]},
        march: {epsilon: 0.000014, normalEpsilon: 0.00004, maxSteps: 1400},
    });
}
