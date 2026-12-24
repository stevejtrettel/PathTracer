import {scene, solid, knob} from '../../../js/scenegen/index.js';
import {studio, subsurface} from '../../../js/presets/index.js';

export function rose(name, shape, {height, angle = 0}){
    const flight = knob('flight', {
        label: 'Mean free path',
        min: 0.0008,
        max: 0.016,
        step: 0.0001,
        value: 0.0062,
    });

    return scene({
        objects: [
            solid(name, {
                at: [0, height, 0],
                rotate: {axis: [0, 1, 0], angle},
                shape,
                material: subsurface({
                    absorb: [2, 26, 23],
                    ior: 1.37,
                    meanFreePath: flight,
                    scatter: 0.59,
                    roughness: 0.22,
                }),
            }),
        ],
        ...studio({color: [0.56, 0.62, 0.68]}),
        march: {interior: 'march', epsilon: 0.000047, normalEpsilon: 0.00009, maxSteps: 550},
    });
}
