import {scene, solid, shapes, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {apollonianPacking, gloss, metal, sphereLight} from '../../../js/presets/index.js';
import source from './relief.glsl?raw';

const {relief} = shapes(source);
const bends = [-3, 5, 8, 8];

const steps = knob('steps', {
    label: 'Replacements',
    type: 'int',
    min: 0,
    max: 24,
    value: 7,
});
const showRings = knob('showRings', {label: 'Gold rings', type: 'bool', value: false});
const rule = knob('rule', {
    group: '0 Bend · 1 Prime · 2 Generation',
    label: 'Height rule',
    type: 'int',
    min: 0,
    max: 2,
    value: 0,
});
const rise = knob('rise', {
    label: 'Height scale',
    min: 0.1,
    max: 2,
    value: 0.78,
});
const prime = knob('primeColor', {label: 'Prime bends', type: 'color', value: [0.015, 0.32, 0.31]});
const other = knob('otherColor', {label: 'Other bends', type: 'color', value: [0.92, 0.71, 0.43]});

const packing = apollonianPacking(bends, {
    steps,
    geometry: circles => relief({...circles, extent: 4, showRings, rule, rise}),
});

const gold = metal({specular: [0.96, 0.52, 0.14], gloss: 0.57, roughness: 0.22});
const enamel = gloss({
    diffuse: glsl`primeBend(packingData.curvature) ? ${prime} : ${other}`,
    gloss: 0.065,
    roughness: 0.19,
});
const ink = gloss({diffuse: [0.008, 0.018, 0.034], gloss: 0.01, roughness: 0.4});

export default scene({
    objects: [
        solid('relief', {
            shape: packing,
            material: enamel
                .where(glsl`${showRings} || -packingData.gap < 0.025*packingData.radius`, gold),
        }),
        solid('table', {
            at: [0, 0, glsl`${showRings} ? -0.092 : -0.002`],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: ink,
        }),
    ],
    lights: [
        sphereLight({at: [-2.6, 2, 3.1], radius: 1.5, power: 3.5}),
    ],
    sky: {type: 'gradient', top: [0.92, 0.94, 1], bottom: [0.17, 0.16, 0.2]},
    march: {epsilon: 0.000023, normalEpsilon: 0.00004, maxSteps: 360},
});
