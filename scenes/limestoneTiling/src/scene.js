import {scene, solid, shapes, knob, trace} from '../../../js/scenegen/index.js';
import {concrete, gloss, sphereLight} from '../../../js/presets/index.js';
import source from '../../shared/tilings/relief.glsl?raw';

const {carving} = shapes(source);

const depth = knob('depth', {
    label: 'Carving depth',
    min: 0.005,
    max: 0.1,
    value: 0.063,
});

export default scene({
    objects: [
        solid('limestone', {
            shape: carving({depth}),
            material: concrete({scale: 7.5, pigment: [1, 0.81, 0.57], pores: 0.025, aggregate: 0.13}),
        }),
    ],
    lights: [
        sphereLight({at: [-4.8, 1.5, -1.6], radius: 0.42, power: 460, color: [1, 0.87, 0.69]}),
    ],
    environment: trace.halfSpace('floor', {
        at: [0, -0.21, 0],
        normal: [0, 1, 0],
        material: gloss({diffuse: [0.082, 0.052, 0.031], gloss: 0.012, roughness: 0.6}),
    }),
    sky: {type: 'gradient', top: [0.36, 0.42, 0.52], bottom: [0.07, 0.08, 0.1]},
    march: {epsilon: 0.00003, maxSteps: 400},
});
