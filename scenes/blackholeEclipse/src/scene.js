import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';

const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.4,
    value: 0.23,
    step: 0.005,
});

// The camera, hole and rear globe lie on the same line.
const globe = lib.ball({radius: 0.92});
const room = lib.box({halfSize: [10, 5, 12]}).translate([0, 2.5, 0])
    .subtract(globe.translate([0, -0.63, -3.5]))
    .subtract(globe.translate([-3.15, -1.58, 0.75]))
    .subtract(globe.translate([3.15, -1.58, 0.75]));

export default scene({
    glsl: [glsl`
        // Two families of diagonal seams divide the opal into diamonds.
        vec3 lantern(vec3 n) {
            float u = atan(n.x, n.z)*6.0/PI;
            float v = asin(clamp(n.y, -1.0, 1.0))*8.0/PI;
            vec2 cell = vec2(u + v, u - v);
            vec2 d = abs(fract(cell) - 0.5);
            float seam = max(d.x, d.y);
            vec3 ivory = vec3(1.65, 0.98, 0.44);
            vec3 amber = vec3(1.85, 0.29, 0.026);
            vec3 teal = vec3(0.009, 0.17, 0.22);
            float row = abs(floor(cell.x) - floor(cell.y));
            vec3 pane = row < 1.0 ? amber : (row < 3.0 ? teal : ivory);
            if (seam > 0.447 || abs(abs(v) - 2.5) < 0.04) return vec3(0.028, 0.012, 0.004);
            if (length(d) < 0.09) return ivory;
            return pane*(1.0 - 1.7*seam*seam)*(0.55 + 0.9*fbm(6.0*n));
        }

        vec3 glow(vec3 p) {
            vec3 q = p - vec3(0, -0.63, -3.5);
            if (length(q) < 0.923) return lantern(normalize(q));
            q = p - vec3(sign(p.x)*3.15, -1.58, 0.75);
            if (length(q) < 0.923) return lantern(normalize(q));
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
                emit: glsl`glow(q)`,
                diffuse: [0.05, 0.065, 0.08],
                specular: [0.45, 0.46, 0.48],
                gloss: glsl`q.y < -2.49 ? 0.35 : 0.0`,
                roughness: glsl`q.y < -2.49 ? 0.12 : 1.0`,
            }),
        }),
    ],
});
