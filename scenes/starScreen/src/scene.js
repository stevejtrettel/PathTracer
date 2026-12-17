import {scene, solid, lib, knob, shapes, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, sphereLight} from '../../../js/presets/index.js';
import source from './star.glsl?raw';

const {star} = shapes(source);

const points = knob('points', {
    label: 'Star points',
    type: 'int',
    min: 7,
    max: 12,
    value: 7,
});
const valley = knob('valley', {
    label: 'Valley radius',
    min: 0.19,
    max: 0.42,
    value: 0.248,
});
const width = knob('width', {
    label: 'Stroke',
    min: 0.025,
    max: 0.11,
    step: 0.001,
    value: 0.06,
});

const ivory = gloss({diffuse: [0.95, 0.84, 0.63], gloss: 0.07, roughness: 0.25});
const brass = metal({specular: [0.98, 0.51, 0.115], gloss: 0.62, roughness: 0.21});

export default scene({
    objects: [
        solid('stars', {
            shape: star({points, valley, width}),
            material: ivory.where(glsl`trimData > 0.68`, brass),
        }),
        solid('rim', {
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.034}),
            material: brass,
        }),
        solid('wall', {
            at: [0, 0, -0.115],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: gloss({diffuse: [0.018, 0.145, 0.165], gloss: 0.01, roughness: 0.45}),
        }),
    ],
    lights: [
        sphereLight({at: [-2, 2.5, 2.6], radius: 1.2, power: 4.6}),
    ],
    sky: {type: 'gradient', top: [0.67, 0.81, 1], bottom: [0.14, 0.095, 0.08]},
    march: {epsilon: 0.000018, normalEpsilon: 0.000036, maxSteps: 500},
});
