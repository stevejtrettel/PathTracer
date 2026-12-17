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
    value: 0.035,
});

const ivory = gloss({diffuse: [0.83, 0.8, 0.73], gloss: 0.09, roughness: 0.28});
const gold = metal({specular: [0.64, 0.49, 0.32], gloss: 0.7, roughness: 0.21});
const lapis = gloss({diffuse: [0.014, 0.024, 0.046], gloss: 0.09, roughness: 0.25});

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
            material: lapis,
        }),
    ],
    lights: [
        sphereLight({at: [-3.8, -1.9, 3.25], radius: 1.2, power: 9, color: [1, 0.82, 0.62]}),
    ],
    sky: {type: 'gradient', top: [0.36, 0.43, 0.57], bottom: [0.04, 0.06, 0.09]},
    march: {epsilon: 0.00008, maxSteps: 480},
});
