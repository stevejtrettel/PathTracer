import {scene, solid, lib, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {apollonianPacking, gloss, metal, metals, quadLight, slate} from '../../../js/presets/index.js';
import source from './tray.glsl?raw';

const {tray} = shapes(source);

const steps = knob('steps', {
    label: 'Replacements',
    type: 'int',
    min: 0,
    max: 24,
    value: 14,
});
const kerf = knob('kerf', {
    label: 'Gap',
    min: 0.002,
    max: 0.04,
    value: 0.015,
    step: 0.001,
});
const lift = knob('lift', {
    label: 'Small tile lift',
    min: 0,
    max: 0.09,
    value: 0.048,
});
const warm = knob('warm', {type: 'bool', label: 'Ivory and bronze', value: false});

// Stone tiles in one dye, with the circles of prime bend in metal.
const dye = glsl`(${warm} ? vec3(0.67, 0.57, 0.43) : vec3(0.008, 0.114, 0.135))`;
const accent = metal({specular: metals.brass, gloss: 0.8, roughness: 0.245})
    .where(glsl`${warm}`, metal({specular: metals.bronze, gloss: 0.83, roughness: 0.215}));
const dark = gloss({diffuse: [0.005, 0.008, 0.012], gloss: 0.025, roughness: 0.45});
const stone = gloss({
    diffuse: glsl`mix(${dye}, mineral(q, tileData, ${dye}), 0.38)`,
    gloss: 0.033,
    roughness: 0.34,
});
const finish = stone
    .where(glsl`tileClass(tileData.curvature, 2) == 3 || length(q.xy) > 1.004`, accent)
    .where(glsl`q.z < 0.0001 && length(q.xy) < 1.004`, dark);

const shape = apollonianPacking([-6, 11, 14, 15], {
    steps,
    geometry: circles => tray({...circles, stock: 0.09, kerf, lift}),
});

export const primeInlay = scene({
    objects: [
        solid('packing', {
            shape,
            rotate: {axis: [0, 0, 1], angle: -26},
            material: finish,
        }),
        solid('table', {
            at: [0, 0, -0.084],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: slate({scale: 1.55, roughness: 0.38}),
        }),
    ],
    lights: [
        quadLight({
            name: 'window',
            at: [-3.1, 0.3, 2.3],
            u: [1.2, 0, 0.85],
            v: [0, 1.5, 0],
            power: 5,
            color: [1, 0.89, 0.72],
        }),
        quadLight({
            name: 'strip',
            at: [0.75, 2.4, 2.65],
            u: [1.7, 0, 0],
            v: [0, 0.19, -0.16],
            power: 3.5,
            color: [1, 0.87, 0.63],
        }),
    ],
    sky: {type: 'gradient', top: [0.34, 0.43, 0.55], bottom: [0.06, 0.048, 0.039]},
    march: {epsilon: 0.000018, normalEpsilon: 0.000036, maxSteps: 570},
});
