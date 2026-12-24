import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {gloss, studio, sphereLight} from '../../../js/presets/index.js';
import {tetrahedralCaps} from '../../shared/packings/descartes.js';
import source from '../../shared/packings/spherical.glsl?raw';

const {shell} = shapes(source);
const steps = knob('steps', {
    label: 'Replacements',
    type: 'int',
    min: 0,
    max: 120,
    value: 60,
});
const width = knob('width', {
    label: 'Tube radius',
    min: 0.0002,
    max: 0.012,
    step: 0.0001,
    value: 0.0005,
});

export default scene({
    objects: [
        solid('shell', {
            shape: shell({seed: tetrahedralCaps, steps, width}),
            material: gloss({diffuse: [0.8, 0.73, 0.6], gloss: 0.085, roughness: 0.23}),
        }),
    ],
    environment: studio({floor: -3, color: [0.035, 0.087, 0.16]}).environment,
    lights: [
        sphereLight({
            name: 'key',
            at: [-3, -0.9, 2],
            radius: 1.6,
            power: 4,
            color: [1, 0.87, 0.71],
        }),
        sphereLight({
            name: 'rim',
            at: [3, 1, 2],
            radius: 1.1,
            power: 7,
            color: [0.58, 0.79, 1],
        }),
    ],
    march: {epsilon: 0.000006, normalEpsilon: 0.000012, maxSteps: 600},
});
