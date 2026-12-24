import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';

const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.36,
    value: 0.18,
    step: 0.005,
});

// Each boundary belongs to the same optical region, so light still
// follows the field after bouncing off the floor or the walls.
const room = lib.box({halfSize: [8, 3.7, 7.55]}).translate([0, 0.65, 1.95])
    .subtract(lib.ball({radius: 0.21}).translate([0, 1.88, 0]))
    .subtract(lib.cylinder({
        radius: 0.115,
        halfHeight: 0.045,
        rounding: 0.018,
    }).translate([0, 2.08, 0]))
    .subtract(lib.cylinder({
        radius: 0.065,
        halfHeight: 0.11,
        rounding: 0.025,
    }).translate([0, 2.2, 0]))
    .subtract(lib.cylinder({
        radius: 0.018,
        halfHeight: 1.2,
        rounding: 0,
    }).translate([0, 3.45, 0]));

export default scene({
    glsl: [glsl`
        vec3 radiance(vec3 p) {
            if (length(p - vec3(0, 1.88, 0)) < 0.212) return vec3(144, 62, 19);
            // Broad cool fill from the left wall, outside the frame.
            if (p.x < -7.99) return vec3(0.045, 0.11, 0.22);
            return vec3(0);
        }

        vec3 pigment(vec3 p) {
            if (p.y < -3.04) return vec3(0.44, 0.41, 0.37);
            if (length(p.xz) < 0.6) return vec3(0.06, 0.028, 0.012);
            return vec3(0.085, 0.17, 0.22);
        }
    `],
    objects: [
        solid('room', {
            shape: room,
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
                transmit: 0,
            }).with({
                emit: glsl`radiance(q)`,
                diffuse: glsl`pigment(q)`,
                specular: glsl`pigment(q)`,
                roughness: 1,
            }),
        }),
    ],
});
