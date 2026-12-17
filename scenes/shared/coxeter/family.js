import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';
import source from './family.glsl?raw';

const {mirrorGasket} = shapes(source);

export function gasket(n){
    const order = knob('order', {
        label: 'Angle π/n',
        type: 'int',
        min: 4,
        max: 10,
        value: n,
    });
    const width = knob('width', {
        label: 'Thickness',
        min: 0.0001,
        max: 0.012,
        step: 0.0001,
        value: 0.002,
    });
    // At order four the exterior is a complete sphere. Start with a section.
    const cut = knob('cut', {
        label: 'Section depth',
        min: 0,
        max: 1,
        step: 0.005,
        value: n === 4 ? 0.65 : 0,
    });

    return scene({
        objects: [
            solid('gasket', {
                shape: mirrorGasket({width, order, cut}),
                material: gloss({diffuse: [0.82, 0.68, 0.48], gloss: 0.1, roughness: 0.26}),
            }),
        ],
        environment: portraitStudio({size: 3, color: [0.008, 0.014, 0.027], key: 5, rim: 24, fill: 1}),
        march: {epsilon: 0.000024, normalEpsilon: 0.00005, maxSteps: 550},
    });
}
