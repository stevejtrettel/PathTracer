import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {glass, gloss, metal, metals, studio} from '../../../js/presets/index.js';
import source from './disks.glsl?raw';

const {pierced, pane, rods} = shapes(source);

const radius = knob('radius', {
    label: 'Sphere radius',
    min: 0.81,
    max: 0.9995,
    step: 0.0001,
    value: 0.999,
});
const wall = knob('wall', {
    label: 'Shell thickness',
    min: 0.001,
    max: 0.06,
    step: 0.0001,
    value: 0.0035,
});
const filled = knob('filled', {
    label: 'Glass panels',
    type: 'bool',
    value: true,
});
const line = knob('line', {
    label: 'Rod radius',
    min: 0,
    max: 0.09,
    value: 0.045,
});

const clear = glass({ior: 1.49, roughness: 0.01});
const glaze = gloss({diffuse: [0.006, 0.039, 0.090], gloss: 0.052, roughness: 0.20});
const gold = metal({specular: metals.gold, roughness: 0.29});

export default scene({
    objects: [
        solid('shell', {
            shape: pierced({radius, wall}),
            material: glaze.where(glsl`partData == 1`, gold),
        }).rotateX(37).rotateY(49).rotateZ(-18),
        solid('windows', {
            shape: pane({radius, wall, filled}),
            material: clear,
        }).rotateX(37).rotateY(49).rotateZ(-18),
        solid('silverRods', {
            shape: rods({radius, wall, filled, line}),
            material: metal({specular: metals.silver, roughness: 0.18}),
        }).rotateX(37).rotateY(49).rotateZ(-18),
    ],
    ...studio({floor: -0.999, color: [0.041, 0.047, 0.056]}),
    march: {epsilon: 0.000009, normalEpsilon: 0.000018, maxSteps: 550},
});
