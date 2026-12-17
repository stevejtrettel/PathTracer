import {scene, solid, knob, shapes, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, sphereLight} from '../../../js/presets/index.js';
import source from './rings.glsl?raw';

const {rings} = shapes(source);

const overlap = knob('overlap', {
    label: 'Overlap',
    min: 0.10,
    max: 0.16,
    step: 0.001,
    value: 0.13,
});
const width = knob('strandWidth', {
    label: 'Ribbon width',
    min: 0.025,
    max: 0.085,
    step: 0.001,
    value: 0.074,
});

const gold = metal({specular: [0.99, 0.68, 0.26], gloss: 0.56, roughness: 0.22});

export default scene({
    objects: [
        solid('weave', {
            shape: rings({overlap, width}),
            material: gloss({diffuse: glsl`silkColor(weaveData)`, gloss: 0.018, roughness: 0.32})
                .where(glsl`weaveData.y > 0.73 && weaveData.y < 0.9`, gold),
        }),
        solid('rim', {
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.022}),
            material: gold,
        }),
        solid('cloth', {
            at: [0, 0, -0.08],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: gloss({diffuse: [0.075, 0.032, 0.029], gloss: 0.004, roughness: 0.45}),
        }),
    ],
    lights: [
        sphereLight({at: [-2, 2, 3.4], radius: 1.8, power: 2.2}),
    ],
    sky: {type: 'gradient', top: [0.85, 0.9, 1], bottom: [0.24, 0.18, 0.15]},
    march: {epsilon: 0.00004, maxSteps: 200},
});
