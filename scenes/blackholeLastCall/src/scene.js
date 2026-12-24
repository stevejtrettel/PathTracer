import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {tumbler, bottle} from '../../shared/bar/bar.js';
import {cocktailBar} from '../../shared/bar/cocktailBar.js';

const strength = knob('strength', {label: 'Mass scale', min: 0, max: 1.6, step: 0.01, value: 1});

// Each potential reaches zero inside the box. Leave a gap between the
// box and the nearest drink so rays return to air before meeting glass.
const lens = solid('lens', {
    at: [0, 2.04, 2.68],
    shape: lib.box({halfSize: [1.97, 1.62, 1.36]}),
    material: gradedIndex({
        ior: glsl`pow(1.0 + ${strength}*(
            0.047*potential(q - vec3(-0.42, 0.01, 0.26), 0.98)
          + 0.028*potential(q - vec3(0.23, 0.57, -0.37), 0.84)
          + 0.036*potential(q - vec3(1.04, -0.22, 0.08), 0.88)), 2.0)`,
    }),
});

export default scene({
    ...cocktailBar,
    objects: [
        lens,
        tumbler('bitters', -1.38, 0, {level: 0.54, absorb: [0.14, 2.12, 3.6], ior: 1.36}),
        tumbler('whisky', 1.47, -0.69, {level: 0.26, absorb: [0.11, 0.89, 3.8], ior: 1.36}),
        tumbler('shot', -0.04, 0.66, {
            radius: 0.39, height: 0.62, base: 0.16, level: 0.26, absorb: [0.04, 0.01, 0.01], ior: 1.35,
        }),
        bottle('gin', -3.26, -3.7, {
            baseRadius: 0.94, baseHeight: 1.35, neckHeight: 0.93, fill: 0.18,
            tint: [0.72, 0.16, 0.12], absorb: [0.08, 0.02, 0.01],
        }),
        bottle('campari', 0.89, -4.82, {
            baseRadius: 0.82, baseHeight: 1.88, neckHeight: 0.67, fill: 0.45,
            absorb: [0.21, 3.1, 2.65],
        }),
        bottle('vermouth', 3.26, -3.45, {
            baseRadius: 0.74, baseHeight: 1.55, neckHeight: 0.76, fill: 0.21,
            tint: [0.23, 0.35, 0.8], absorb: [0.37, 0.93, 2.4],
        }),
    ],
});
