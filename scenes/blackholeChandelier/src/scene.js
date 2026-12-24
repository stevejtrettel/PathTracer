import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';

const mass = knob('mass', {label: 'Mass', min: 0, max: 0.5, value: 0.29, step: 0.005});

// Hang the bulbs from three concentric hoops at staggered heights.
function tier(radius, height, count) {
    const drop = (3.4 - height)/2;
    const pendant = lib.ball({radius: 0.117})
        .union(lib.cylinder({radius: 0.048, halfHeight: 0.054, rounding: 0.012}).translate([0, 0.15, 0]))
        .union(lib.cylinder({radius: 0.009, halfHeight: drop, rounding: 0}).translate([0, drop, 0]));
    return pendant.translate([radius, height, 0]).radial(count)
        .union(lib.torus({ringRadius: radius, tubeRadius: 0.027}).rotateX(90).translate([0, 3.4, 0]));
}

const room = lib.box({halfSize: [9, 5, 11]})
    .subtract(tier(2.1, -1.42, 14))
    .subtract(tier(2.85, 0.06, 18))
    .subtract(tier(3.45, 1.55, 26));

export default scene({
    glsl: [glsl`
        vec3 lightAt(vec3 p) {
            if (length(p) >= 5.0) return vec3(0.004, 0.012, 0.023);
            vec2 q = vec2(length(p.xz), p.y);
            if (distance(q, vec2(2.1, -1.42)) < 0.118) return vec3(6, 1.45, 0.2);
            if (distance(q, vec2(2.85, 0.06)) < 0.118) return vec3(7, 3.6, 1.12);
            if (distance(q, vec2(3.45, 1.55)) < 0.118) return vec3(5, 3.6, 1.9);
            return vec3(0);
        }
    `],
    objects: [
        solid('room', {
            shape: room,
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
                transmit: 0,
            }).with({
                emit: glsl`lightAt(q)`,
                diffuse: [0.006, 0.006, 0.006],
                specular: [0.82, 0.46, 0.14],
                gloss: glsl`length(q) < 4.99 ? 0.45 : 0.0`,
                roughness: glsl`length(q) < 4.99 ? 0.22 : 1.0`,
            }),
        }),
    ],
});
