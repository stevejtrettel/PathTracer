import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';
import source from './gasket.glsl?raw';

const {carvedGasket, clippedGasket} = shapes(source);

export function gasketStudy({r2, clipped = false}){
    const foldOffset = knob('foldOffset', {
        label: 'Fold offset',
        min: 0.4,
        max: 0.6,
        step: 0.001,
        value: 0.5,
    });
    const width = knob('width', {
        label: 'Field level',
        min: 0.0001,
        max: 0.012,
        step: 0.0001,
        value: 0.0012,
    });
    const shape = clipped
        ? clippedGasket({r2, foldOffset, width, stepScale: 0.18})
        : carvedGasket({r2, foldOffset, width});

    return scene({
        objects: [
            solid('gasket', {
                shape,
                material: gloss({diffuse: [0.82, 0.68, 0.48], gloss: 0.1, roughness: 0.26}),
            }),
        ],
        environment: portraitStudio({
            size: clipped ? 1.25 : 3,
            color: [0.008, 0.014, 0.027],
            key: 5,
            rim: 24,
            fill: 1,
        }),
        march: {epsilon: 0.000024, normalEpsilon: 0.00005, maxSteps: 550},
    });
}
