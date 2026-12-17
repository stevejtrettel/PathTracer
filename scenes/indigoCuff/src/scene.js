import {scene, solid, knob, lib, shapes, glsl} from '../../../js/scenegen/index.js';
import {metal, gloss, sphereLight} from '../../../js/presets/index.js';
import source from './cuff.glsl?raw';

const {cuff} = shapes(source);
const repeats = knob('repeats', {
    label: 'Hexagons around cuff',
    type: 'int',
    min: 6,
    max: 24,
    value: 16,
});
const silver = metal({specular: [0.94, 0.85, 0.69], gloss: 0.8, roughness: 0.18});
const indigo = gloss({diffuse: [0.016, 0.036, 0.16], gloss: 0.08, roughness: 0.18});
const skyBlue = gloss({diffuse: [0.09, 0.42, 0.66], gloss: 0.1, roughness: 0.2});
const rim = lib.torus({ringRadius: 0.956, tubeRadius: 0.045}).rotate([1, 0, 0], 90);

export default scene({
    objects: [
        solid('bracelet', {
            shape: cuff({repeats}),
            material: indigo
                .where(glsl`partData == 2`, skyBlue)
                .where(glsl`partData == 1`, silver),
        }),
        solid('upper', {
            at: [0, 0.345, 0],
            shape: rim,
            material: silver,
        }),
        solid('lower', {
            at: [0, -0.345, 0],
            shape: rim,
            material: silver,
        }),
        solid('table', {
            at: [0, -0.39, 0],
            shape: lib.halfSpace({normal: [0, 1, 0]}),
            material: gloss({diffuse: [0.41, 0.295, 0.2], gloss: 0.015, roughness: 0.4}),
        }),
    ],
    lights: [
        sphereLight({at: [-2, 3.5, 2], radius: 1.6, power: 3}),
    ],
    sky: {type: 'gradient', top: [0.95, 0.96, 1], bottom: [0.12, 0.13, 0.17]},
    march: {epsilon: 0.00004, maxSteps: 240},
});
