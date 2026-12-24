import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';

const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.35,
    value: 0.17,
    step: 0.005,
});

// Open a tall window in the west wall. The bars and deep reveal cast shadows.
const wall = lib.box({halfSize: [0.16, 5, 11]})
    .subtract(lib.box({halfSize: [0.3, 2.2, 1.8]}))
    .union(lib.box({halfSize: [0.07, 2.25, 0.095]}))
    .union(lib.box({halfSize: [0.07, 0.105, 1.85]}).translate([0, 0.72, 0]))
    .union(lib.box({halfSize: [0.07, 0.105, 1.85]}).translate([0, -0.72, 0]));

// The room and the space beyond the window share one optical field.
const room = lib.box({halfSize: [8, 4, 7.5]}).translate([0, 2.1, 2.5])
    .subtract(wall.translate([-3, 1.25, 0]));

export default scene({
    glsl: [glsl`
        vec3 daylight(vec3 p) {
            if (p.x < -7.99) {
                if (length(p.yz - vec2(5.38, -2.6)) < 0.46) return vec3(500, 260, 105);
                return vec3(0.63, 0.93, 1.45);
            }
            if (p.z > 9.99) return vec3(0.07, 0.10, 0.16);
            return vec3(0);
        }

        vec3 plaster(vec3 p) {
            if (abs(p.x+3.0) < 0.09 && abs(p.y-1.25) < 2.21 && abs(p.z)<1.81)
                return vec3(0.025, 0.017, 0.012);
            vec3 pigment = p.y < -1.89 ? vec3(0.49, 0.41, 0.32) : vec3(0.31, 0.36, 0.4);
            return pigment*(0.84 + 0.32*fbm(5.0*p));
        }
    `],
    objects: [
        solid('room', {
            shape: room,
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
                transmit: 0,
            }).with({
                emit: glsl`daylight(q)`,
                diffuse: glsl`plaster(q)`,
                specular: glsl`plaster(q)`,
                roughness: 1,
            }),
        }),
    ],
});
