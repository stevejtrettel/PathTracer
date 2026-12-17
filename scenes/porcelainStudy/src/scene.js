import {dish} from '../../shared/studies/dishStudy.js';
import {scene, lib, trace, solid, knob} from '../../../js/scenegen/index.js';
import {recipe, matte, sphereLight} from '../../../js/presets/index.js';
import source from './porcelain.glsl?raw';

const density = knob('density', {
    label: 'Pattern density',
    min: 0.6,
    max: 7,
    value: 2.6,
});
const porcelain = recipe(source, {
    cobalt: [0.005, 0.026, 0.19],
    gloss: 0.065,
    roughness: 0.105,
});
const material = porcelain({density});

const knot = lib.torusKnot({
    ringRadius: 0.435,
    orbitRadius: 0.184,
    tubeRadius: 0.105,
    turns: 2,
    twists: 3,
}).rotate([0, 1, 0], 30).rotate([1, 0, 0], 90);

export default scene({
    objects: [
        solid('plate', {
            at: [-0.8, 0, 0.19],
            shape: dish,
            material,
        }),
        solid('knot', {
            at: [0.78, 0, 0.30],
            shape: knot,
            material,
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-4, -2, 4], radius: 1.35, power: 7, color: [1, 0.93, 0.83]}),
        sphereLight({name: 'rim', at: [4, 3, 3], radius: 1.15, power: 5, color: [0.77, 0.88, 1]}),
    ],
    environment: trace.halfSpace('paper', {
        normal: [0, 0, 1],
        material: matte({diffuse: [0.10, 0.098, 0.11]}),
    }),
    sky: {type: 'gradient', top: [0.56, 0.63, 0.74], bottom: [0.21, 0.18, 0.16]},
    march: {epsilon: 0.00008},
});
