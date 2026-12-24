import {scene, solid, lib, glsl} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {disk, fire} from '../../shared/optics/accretion.js';

const space = lib.ball({radius: 40})
    .subtract(disk(2.65, 0.94).translate([-2, 0, 0]))
    .subtract(disk(1.59, 0.564).translate([2.4, 0.3, 0]));

export default scene({
    glsl: [fire, glsl`
        const vec3 leftHole = vec3(-2.0, 0.0, 0.0);
        const vec3 rightHole = vec3(2.4, 0.3, 0.0);

        vec3 duet(vec3 p) {
            if (length(p) > 10.0) return vec3(0.001, 0.002, 0.005);
            if (p.x < 0.75)
                return embers(p-leftHole, 4.0, vec3(2.3, 0.51, 0.12), vec3(3.5, 2.3, 1.35));
            return embers((p-rightHole)/0.6, 4.0, vec3(0.055, 0.61, 1.4), vec3(1.6, 2.5, 3.5));
        }
    `],
    objects: [
        solid('space', {
            shape: space,
            material: gradedIndex({
                ior: glsl`pow(1.0 + 0.25/max(length(q-leftHole), 1e-4)
                    + 0.15/max(length(q-rightHole), 1e-4), 2.0)`,
                transmit: 0,
            }).with({emit: glsl`duet(q)`, diffuse: [0, 0, 0]}),
        }),
    ],
});
