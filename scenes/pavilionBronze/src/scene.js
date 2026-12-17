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
    value: 0.04,
});

const ivory = gloss({diffuse: [0.73, 0.69, 0.59], gloss: 0.13, roughness: 0.17});
const bronze = metal({specular: [0.53, 0.35, 0.19], gloss: 0.66, roughness: 0.19});
const clay = gloss({diffuse: [0.56, 0.16, 0.061], gloss: 0.09, roughness: 0.24});

export default scene({
    objects: [
        solid('temple', {
            shape: pavilion({span, rise, post, ornate, bend}),
            material: clay
                .where(glsl`partData == 0`, ivory)
                .where(glsl`partData == 1`, bronze),
        }),
        solid('floor', {
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: gloss({diffuse: [0.045, 0.285, 0.31], roughness: 0.32})
                .where(glsl`pavilionInlay(q.xy, ${bend})`, bronze),
        }),
    ],
    lights: [
        sphereLight({at: [-7, 1.7, 6.2], radius: 1.1, power: 35, color: [1, 0.82, 0.54]}),
    ],
    sky: {type: 'gradient', top: [0.74, 0.81, 0.91], bottom: [0.43, 0.47, 0.55]},
    march: {epsilon: 0.00008, maxSteps: 480},
});
