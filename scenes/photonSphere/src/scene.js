import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {schwarzschild, photonRadius} from '../../shared/optics/schwarzschild.js';

const mass = 1;
const space = schwarzschild(mass);
const radius = knob('radius', {
    label: 'Radius / photon radius', min: 0.55, max: 2.5, step: 0.005, value: 1,
});
const thickness = knob('thickness', {
    label: 'Shell thickness', min: 0.03, max: 0.6, step: 0.005, value: 0.09,
});
const emission = knob('emission', {
    label: 'Emission', min: 0, max: 3, step: 0.01, value: 0.41,
});

// Both sides have the same index. The only change on crossing the shell
// is that each unit of curved path inside it contributes amber light.
const shell = lib.ball({radius: glsl`${radius}*${photonRadius(mass)}`})
    .shell(glsl`0.5*${thickness}`);

export default scene({
    objects: [
        solid('corona', {
            shape: shell,
            material: space.with({glow: glsl`${emission}*vec3(1, 0.32, 0.055)`}),
        }),
        solid('space', {
            shape: lib.ball({radius: 40}).subtract(shell),
            // Only the distant boundary uses this finish. It absorbs escaping rays.
            material: space.with({transmit: 0, diffuse: [0, 0, 0], specular: [0, 0, 0]}),
        }),
    ],
    sky: {type: 'gradient', top: [0, 0, 0], bottom: [0, 0, 0]},
    march: {epsilon: 0.00005, maxSteps: 1800, maxDist: 150},
});
