import {surface, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {juliaStack, gloss, cosinePalette} from '../../../js/presets/index.js';
import {dynamicsStudio} from '../../shared/studios/dynamicsStudio.js';

const center = knob('juliaC', {
    type: 'vec2',
    label: 'Parameter at z = 0',
    min: -2,
    max: 2,
    value: [-0.1, 0.34],
});
const slope = knob('juliaSlope', {
    type: 'vec2',
    label: 'Change in c per unit z',
    min: -1.5,
    max: 1.5,
    value: [0.62, 0.22],
});
const iterations = knob('orbitLimit', {
    type: 'int',
    label: 'Iterations',
    min: 2,
    max: 9,
    value: 6,
});
const top = knob('sliceTop', {
    label: 'Cut height',
    min: -1,
    max: 1,
    value: 1,
});
const color = cosinePalette(glsl`0.56*(parameterData.x + 0.1)`, {
    base: [0.41, 0.30, 0.28],
    amplitude: [0.39, 0.2, 0.26],
    phase: [0.75, 0.98, 0.22],
});

export default dynamicsStudio(surface('family', {
    shape: juliaStack({center, slope, iterations}),
    clip: lib.ball({radius: 3}).modify(glsl`max(d, max(q.z - ${top}, -1.0 - q.z))`),
    front: gloss({diffuse: color, gloss: 0.14, roughness: 0.18}),
    back: gloss({diffuse: [0.52, 0.24, 0.065], gloss: 0.12, roughness: 0.25}),
}));
