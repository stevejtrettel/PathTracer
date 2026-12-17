import {scene, solid, shapes, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal} from '../../../js/presets/index.js';
import source from '../../shared/honeycombs/pavilion.glsl?raw';

const {pavilion} = shapes(source);
const span = knob('roofSpan', {
    label: 'Roof apothem',
    min: 0.7,
    max: 1.72,
    value: 1.29,
});
const rise = knob('roofHeight', {
    label: 'Height',
    min: 1.45,
    max: 3.6,
    value: 1.91,
});
const ornate = knob('ornatePosts', {label: 'Original columns', type: 'bool', value: false});
const post = knob('postRadius', {
    label: 'Column radius',
    min: 0.02,
    max: 0.14,
    step: 0.002,
    value: 0.058,
});
const bend = knob('bend', {
    label: 'Bend view',
    min: -0.35,
    max: 0.35,
    value: 0.045,
});

const jade = gloss({diffuse: [0.018, 0.28, 0.24], gloss: 0.13, roughness: 0.17});
const bronze = metal({specular: [0.94, 0.52, 0.16], gloss: 0.66, roughness: 0.19});
const coral = gloss({diffuse: [0.59, 0.084, 0.035], gloss: 0.09, roughness: 0.24});

export default scene({
    objects: [
        solid('temple', {
            shape: pavilion({span, rise, post, ornate, bend}),
            material: coral
                .where(glsl`partData == 0`, jade)
                .where(glsl`partData == 1`, bronze),
        }),
        solid('mosaic', {
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: jade.where(glsl`pavilionInlay(q.xy, ${bend})`, bronze),
        }),
    ],
    lights: [
        sphereLight({at: [-4.5, -1.4, 6.1], radius: 0.78, power: 9, color: [1, 0.82, 0.54]}),
    ],
    sky: {type: 'gradient', top: [0.81, 0.93, 0.98], bottom: [0.59, 0.36, 0.22]},
    march: {epsilon: 0.00008, maxSteps: 480},
});
