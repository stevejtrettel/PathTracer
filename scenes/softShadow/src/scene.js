import {scene, solid, lib, trace, glsl, knob} from '../../../js/scenegen/index.js';
import {matte, sphereLight} from '../../../js/presets/index.js';

const radius = knob('keyRadius', {
    label: 'Light radius',
    min: 0.18,
    max: 2,
    value: 0.84,
});
// Keep total output fixed as the emitting area grows.
const power = glsl`22.0 / (${radius} * ${radius})`;

export default scene({
    objects: [
        solid('arch', {
            at: [-0.75, 1.08, 0],
            shape: lib.torus({ringRadius: 0.86, tubeRadius: 0.22}),
            material: matte({diffuse: [0.82, 0.19, 0.05]}),
        }),
        solid('bead', {
            at: [0.8, 0.42, 0.61],
            shape: lib.ball({radius: 0.42}),
            material: matte({diffuse: [0.16, 0.38, 0.5]}),
        }),
    ],
    lights: [sphereLight({at: [-4.5, 5, 3], radius, power, color: [1, 0.91, 0.8]})],
    environment: trace.halfSpace('paper', {
        normal: [0, 1, 0],
        material: matte({diffuse: [0.65, 0.59, 0.5]}),
    }),
    sky: {type: 'solid', color: [0.15, 0.18, 0.24]},
});
