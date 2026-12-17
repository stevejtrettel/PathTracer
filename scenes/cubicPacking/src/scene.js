import {scene, solid, shapes, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio, metal, metals} from '../../../js/presets/index.js';
import source from './cubic.glsl?raw';

const {cubicFoam} = shapes(source);
const skin = knob('skin', {
    label: 'Thickness', min: 0.0004, max: 0.025, step: 0.0002, value: 0.0012,
});
const steps = knob('steps', {label: 'Folds', type: 'int', min: 2, max: 64, value: 32});
const cut = knob('cut', {label: 'Spherical cut', min: 0.15, max: 1, step: 0.001, value: 0.459});

// Pick out the edges exposed by the spherical cut in brass.
const brass = metal({specular: metals.brass, roughness: 0.34, gloss: 0.71});
const blue = gloss({diffuse: [0.023, 0.093, 0.12], gloss: 0.075, roughness: 0.28});
const packing = solid('packing', {
    shape: cubicFoam({skin, steps}).intersect(lib.ball({radius: cut})),
    material: blue.where(glsl`length(q) > ${cut} - 0.0001`, brass),
});

export default scene({
    objects: [packing.rotateY(-45).rotateX(35.26439)],
    environment: portraitStudio({size: 1.2, color: [0.017, 0.029, 0.047], key: 5, rim: 10}),
    march: {epsilon: 0.000018, normalEpsilon: 0.000035, maxSteps: 640},
});
