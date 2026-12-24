import {scene, solid, lib, glsl} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {disk, fire} from '../../shared/optics/accretion.js';

export default scene({
    glsl: [fire],
    objects: [
        solid('space', {
            shape: lib.ball({radius: 40}).subtract(disk(8, 0.94)),
            material: gradedIndex({
                ior: glsl`pow(1.0 + 0.25/max(length(q), 1e-4), 2.0)`,
                transmit: 0,
            }).with({
                emit: glsl`length(q) > 10.0 ? vec3(0.002, 0.003, 0.006)
                    : embers(q, 8.0, vec3(2.3, 0.51, 0.12), vec3(3.5, 2.3, 1.35))`,
                diffuse: [0, 0, 0],
            }),
        }),
    ],
});
