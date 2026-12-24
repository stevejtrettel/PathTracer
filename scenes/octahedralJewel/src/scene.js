import {scene, solid, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, portraitStudio} from '../../../js/presets/index.js';
import source from './cells.glsl?raw';

const {jewel} = shapes(source);
const gap = knob('gap', {label: 'Cell separation', min: 0, max: 1, value: 0.61});
const window = knob('window', {label: 'Frame width', min: 0.05, max: 0.62, value: 0.197});
const reveal = knob('reveal', {label: 'Remove opposite pair', type: 'bool', value: true});
const gold = metal({specular: metals.gold, roughness: 0.24});
const enamel = gloss({diffuse: [0.54, 0.72, 0.73], gloss: 0.11, roughness: 0.18});
const coral = gloss({diffuse: [0.78, 0.067, 0.012], gloss: 0.1, roughness: 0.22});

export default scene({
    objects: [
        solid('cells', {
            shape: jewel({gap, window, reveal}).rotateY(45).rotateX(35.26439),
            material: enamel.where(glsl`partData == 1`, gold).where(glsl`partData == 0`, coral),
        }),
    ],
    environment: portraitStudio({size: 4, color: [0.032, 0.045, 0.064]}),
    march: {epsilon: 0.000025, maxSteps: 500},
});
