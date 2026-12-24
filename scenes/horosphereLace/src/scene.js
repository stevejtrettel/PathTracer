import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, portraitStudio} from '../../../js/presets/index.js';
import source from './lace.glsl?raw';

const {lace} = shapes(source);
const period = knob('period', {
    label: 'Grid spacing',
    min: 0.2,
    max: 0.84,
    value: 0.54,
});
const gold = metal({specular: metals.gold, roughness: 0.21});
const jade = gloss({diffuse: [0.015, 0.23, 0.22], gloss: 0.16, roughness: 0.14});

export default scene({
    objects: [
        solid('lattice', {
            shape: lace({period}),
            material: gold.where(glsl`partData == 1`, jade),
        }).rotateY(37).rotateZ(34),
    ],
    environment: portraitStudio({color: [0.023, 0.043, 0.054], key: 7, rim: 11}),
    march: {epsilon: 0.000003, normalEpsilon: 0.000006, maxSteps: 720},
});
