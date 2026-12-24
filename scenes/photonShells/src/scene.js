import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {schwarzschild, photonRadius} from '../../shared/optics/schwarzschild.js';

const mass = 1;
const space = schwarzschild(mass);
const orbit = photonRadius(mass);
const inner = knob('inner', {label: 'Amber radius / photon radius', min: 0.6, max: 1, value: 0.975, step: 0.005});
const outer = knob('outer', {label: 'Blue radius / photon radius', min: 1.09, max: 2, value: 1.57, step: 0.005});

const amber = lib.ball({radius: glsl`${orbit}*${inner}`}).shell(0.038);
const blue = lib.ball({radius: glsl`${orbit}*${outer}`}).shell(0.055);

export default scene({
    objects: [
        solid('amber', {
            shape: amber,
            material: space.with({glow: [0.78, 0.22, 0.034]}),
        }),
        solid('blue', {
            shape: blue,
            material: space.with({glow: [0.004, 0.085, 0.21]}),
        }),
        solid('space', {
            shape: lib.ball({radius: 40}).subtract(amber).subtract(blue),
            material: space.with({transmit: 0, diffuse: [0, 0, 0], specular: [0, 0, 0]}),
        }),
    ],
    sky: {type: 'gradient', top: [0, 0, 0], bottom: [0, 0, 0]},
    march: {epsilon: 0.00005, maxSteps: 1800, maxDist: 150},
});
