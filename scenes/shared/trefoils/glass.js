import {scene, solid, knob} from '../../../js/scenegen/index.js';
import {glass, gloss} from '../../../js/presets/index.js';
import {glassStudio} from '../../glassStudio.js';
import {necklaceShapes} from './geometry.js';
import source from './glass.glsl?raw';

const {jeweled} = necklaceShapes(source);

const depth = knob('depth', {
    label: 'Generation',
    type: 'int',
    min: 0,
    max: 3,
    value: 0,
});
const fraction = knob('fraction', {
    label: 'Relative pearl radius',
    min: 0.01,
    max: 0.24,
    step: 0.005,
    value: 0.14,
});
const seat = knob('seat', {
    label: 'Pearl exposure',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.99,
});
const thickness = knob('thickness', {
    label: 'Glass thickness',
    min: 0.015,
    max: 1,
    step: 0.005,
    value: 1,
});
const visible = knob('visible', {label: 'Show glass', type: 'bool', value: true});

export function composition({detail = false} = {}){
    const object = solid('necklace', {
        shape: jeweled({depth, fraction, seat, thickness, visible}),
        materials: {
            crystal: glass({ior: 1.40, roughness: 0.008}),
            pearl: gloss({
                diffuse: [0.929, 0.781, 0.645],
                gloss: 0.17,
                roughness: 0.245,
                emit: [0.12, 0.09, 0.075],
            }),
        },
    });
    return scene({
        objects: [detail ? object.rotateZ(-30).rotateX(-50.33).rotateZ(-51) : object],
        environment: glassStudio({glow: [0.14, 0.066, 0.028], center: [2.7, -2.6]}),
        march: {epsilon: 0.000003, normalEpsilon: 0.000007, maxSteps: 600},
    });
}
