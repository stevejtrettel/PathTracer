import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
const mass = knob('mass', {label: 'Mass', min: 0, max: 0.5, value: 0.18, step: 0.005});

// One sheet with an opening around each center.
const opening = lib.cylinder({radius: 0.96, halfHeight: 0.1, rounding: 0});
const paper = lib.cylinder({radius: 4.2, halfHeight: 0.018, rounding: 0.012})
    .subtract(opening.translate([-1.5, 0, 0]))
    .subtract(opening.translate([1.5, 0, 0]));

export default scene({
    glsl: [glsl`
        float gridDistance(vec2 p) {
            vec2 d = abs(fract(p + 0.5) - 0.5);
            return min(d.x, d.y);
        }

        vec3 graphPaper(vec3 p) {
            float r = length(p.xz);
            if (length(p) > 10.0) return vec3(0.008, 0.017, 0.035);
            if (r > 4.16 || length(vec2(abs(p.x) - 1.5, p.z)) < 0.99 || min(abs(p.x), abs(p.z)) < 0.021)
                return vec3(1.65, 0.12, 0.038);

            vec3 paper = p.y > 0.0 ? vec3(0.93, 0.88, 0.76) : vec3(0.022, 0.087, 0.19);
            vec3 ink = p.y > 0.0 ? vec3(0.008, 0.05, 0.14) : vec3(0.59, 0.84, 1.0);
            if (gridDistance(p.xz) < 0.016) return ink;
            if (gridDistance(5.0*p.xz) < 0.043) return mix(paper, ink, 0.85);
            return paper;
        }
    `],
    objects: [
        solid('space', {
            shape: lib.ball({radius: 40}).subtract(paper),
            material: gradedIndex({
                ior: glsl`pow(1.0
                    + ${mass}/max(length(q - vec3(1.5, 0, 0)), 1e-4)
                    + ${mass}/max(length(q + vec3(1.5, 0, 0)), 1e-4), 2.0)`,
                transmit: 0,
            }).with({emit: glsl`graphPaper(q)`, diffuse: [0, 0, 0]}),
        }),
    ],
});
