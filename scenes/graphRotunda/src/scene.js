import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {disk} from '../../shared/optics/accretion.js';

const mass = knob('mass', {label: 'Mass', min: 0, max: 0.5, value: 0.26, step: 0.005});

// Cut a series of round-headed openings through a thick circular wall.
const drum = (radius, halfHeight) => lib.cylinder({radius, halfHeight, rounding: 0});
const arch = lib.box({halfSize: [1.13, 2.9, 2]})
    .union(drum(1.13, 2).rotateX(90).translate([0, 2.9, 0]))
    .rotateY(90).translate([13.5, 0.5, 0]).radial(30);
const arcade = drum(14, 9).subtract(drum(13, 10)).subtract(arch);
const hall = drum(22, 5.8).translate([0, 3.35, 0])
    .subtract(arcade).subtract(disk(4.2, 0.94));

export default scene({
    glsl: [glsl`
        vec3 radiance(vec3 p) {
            float r = length(p.xz);
            if (r > 21.99) {
                vec3 sky = mix(vec3(0.009, 0.021, 0.04), vec3(0.15, 0.34, 0.52), smoothstep(-1.5, 5.0, p.y));
                float west = exp(-0.05*dot(p.xz - vec2(-14, -17), p.xz - vec2(-14, -17)));
                return sky + vec3(2.6, 0.92, 0.26)*west;
            }
            if (abs(p.y) > 0.04 || r > 4.3) return vec3(0);
            if (r < 1.0 || r > 4.15) return vec3(2.7, 1.05, 0.19);

            vec2 d = abs(fract(3.0*p.xz + 0.5) - 0.5);
            float line = min(d.x, d.y);
            vec3 face = p.y > 0.0 ? vec3(0.008, 0.036, 0.047) : vec3(0.12, 0.023, 0.006);
            vec3 ink = p.y > 0.0 ? vec3(0.31, 0.85, 1.14) : vec3(1.6, 0.84, 0.35);
            return mix(face, ink, 1.0 - smoothstep(0.025, 0.055, line));
        }

        vec3 stone(vec3 p) {
            if (abs(p.y) < 0.04 && length(p.xz) < 4.3) return vec3(0.014, 0.027, 0.04);
            float grain = 0.52 + 0.75*fbm(3.0*p);
            return grain*(p.y < -2.44 ? vec3(0.048, 0.07, 0.085) : vec3(0.23, 0.18, 0.14));
        }
    `],
    objects: [
        solid('space', {
            shape: hall,
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
                transmit: 0,
            }).with({
                emit: glsl`radiance(q)`,
                diffuse: glsl`stone(q)`,
                specular: glsl`q.y < -2.44 ? vec3(0.23, 0.34, 0.38) : stone(q)`,
                gloss: glsl`q.y < -2.44 ? 0.32 : 0.0`,
                roughness: glsl`q.y < -2.44 ? 0.22 : 0.72`,
            }),
        }),
    ],
    march: {maxSteps: 800},
});
