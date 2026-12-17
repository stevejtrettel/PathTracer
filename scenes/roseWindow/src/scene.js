import {scene, solid, shapes, honeycomb, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, metal, gloss} from '../../../js/presets/index.js';
import source from '../../shared/honeycombs/rose.glsl?raw';

const {rose} = shapes(source);
const space = honeycomb([4, 4, 5], {model: 'halfSpace'});

const opening = knob('oculus', {
    label: 'Central opening',
    min: 0.08,
    max: 0.36,
    value: 0.24,
});
const petals = knob('petalCount', {
    label: 'Petals',
    min: 4,
    max: 12,
    step: 4,
    value: 8,
});
const rim = knob('rimRadius', {
    label: 'Raised trim',
    min: 0.01,
    max: 0.065,
    step: 0.001,
    value: 0.037,
});

const ivory = gloss({diffuse: [0.86, 0.68, 0.45], gloss: 0.09, roughness: 0.28});
const gold = metal({specular: [0.99, 0.54, 0.14], gloss: 0.7, roughness: 0.21});
const lapis = gloss({diffuse: [0.012, 0.052, 0.12], gloss: 0.09, roughness: 0.25});

export default scene({
    objects: [
        solid('tracery', {
            shape: rose({opening, petals, rim}),
            material: lapis
                .where(glsl`partData == 0`, ivory)
                .where(glsl`partData == 1`, gold),
        }),
        solid('floor', {
            shape: space.floor(),
            material: lapis.where(glsl`tileData.z > 0.0 && tileData.z < 0.017`, gold),
        }),
    ],
    lights: [
        sphereLight({at: [-4, 0, 5], radius: 1.7, power: 5, color: [1, 0.82, 0.62]}),
    ],
    sky: {type: 'gradient', top: [0.65, 0.79, 1], bottom: [0.22, 0.28, 0.45]},
    march: {epsilon: 0.00008, maxSteps: 480},
});
