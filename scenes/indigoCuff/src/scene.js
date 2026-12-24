import {scene, solid, knob, lib, shapes, glsl} from '../../../js/scenegen/index.js';
import {metal, gloss, quadLight} from '../../../js/presets/index.js';
import source from './cuff.glsl?raw';

const {cuff} = shapes(source);
const repeats = knob('repeats', {
    label: 'Hexagons around cuff',
    type: 'int',
    min: 6,
    max: 24,
    value: 16,
});
const gold = metal({specular: [0.98, 0.59, 0.19], gloss: 0.8, roughness: 0.18});
const indigo = gloss({diffuse: [0.008, 0.014, 0.083], gloss: 0.08, roughness: 0.18});
const skyBlue = gloss({diffuse: [0.012, 0.38, 0.48], gloss: 0.1, roughness: 0.2});
const rim = lib.torus({ringRadius: 0.961, tubeRadius: 0.026}).rotate([1, 0, 0], 90);

export default scene({
    objects: [
        solid('bracelet', {
            shape: cuff({repeats}),
            material: indigo
                .where(glsl`partData == 3`, gloss({
                    diffuse: [0.018, 0.056, 0.23],
                    roughness: 0.16,
                }))
                .where(glsl`partData == 2`, skyBlue)
                .where(glsl`partData == 1`, gold),
        }),
        solid('upper', {
            at: [0, 0.365, 0],
            shape: rim,
            material: gold,
        }),
        solid('lower', {
            at: [0, -0.365, 0],
            shape: rim,
            material: gold,
        }),
        solid('table', {
            at: [0, -0.391, 0],
            shape: lib.halfSpace({normal: [0, 1, 0]}),
            material: gloss({diffuse: [0.039, 0.034, 0.048], gloss: 0.015, roughness: 0.4}),
        }),
    ],
    lights: [
        quadLight({
            name: 'key',
            at: [-2, 2.6, 1.8],
            u: [0.44, 0, 0.49],
            v: [0, 1.6, 0],
            power: 9,
        }),
        quadLight({
            name: 'strip',
            at: [2, 1, 0.65],
            u: [0, 1.3, 0],
            v: [0, 0, 0.18],
            power: 6,
        }),
        quadLight({
            name: 'rim',
            at: [-0.5, 1.7, -2],
            u: [1.5, 0, 0],
            v: [0, 0.32, 0],
            power: 7,
        }),
    ],
    sky: {type: 'gradient', top: [0.18, 0.21, 0.29], bottom: [0.012, 0.01, 0.02]},
    march: {epsilon: 0.000012, maxSteps: 320},
});
