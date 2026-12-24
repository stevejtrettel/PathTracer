import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {disk} from '../../shared/optics/accretion.js';

const mass = knob('mass', {label: 'Mass', min: 0, max: 0.5, value: 0.25, step: 0.005});

// Cut the disk out of the curved space so looping rays can hit either face.
// Reflected paths follow the field all the way back to the studio lights.
const studio = lib.ball({radius: 18})
    .subtract(disk(4.2, 0.94));

export default scene({
    glsl: [glsl`
        // Broad pools of light on the studio shell illuminate both faces.
        vec3 lighting(vec3 p) {
            vec3 n = normalize(p);
            float key = pow(max(0.0, dot(n, normalize(vec3(-0.85, 1, 0.3)))), 7.0);
            float fill = pow(max(0.0, dot(n, normalize(vec3(1, 0.6, 0.25)))), 10.0);
            float bounce = pow(max(0.0, dot(n, normalize(vec3(0.5, -1, 0.62)))), 5.0);
            vec3 backdrop = vec3(0.067, 0.19, 0.26)*exp(-4.2*length(n.xy - vec2(-0.03, 0.22)))
                + vec3(0.075, 0.028, 0.011)*exp(-3.6*length(n.xy - vec2(0.72, -0.3)))
                + vec3(0.002, 0.003, 0.005);
            vec3 softboxes = vec3(4, 3, 2)*key + vec3(1, 2, 3.5)*fill + vec3(1.4, 0.95, 0.6)*bounce;
            return backdrop + smoothstep(0.32, 0.82, abs(n.y))*softboxes;
        }

        float gridDistance(vec2 p) {
            vec2 d = abs(fract(p + 0.5) - 0.5);
            return min(d.x, d.y);
        }

        bool brass(vec3 p) {
            float r = length(p.xz);
            return abs(p.y) < 0.04 && (r > 4.12 || r < 1.02) && r < 5.0;
        }

        vec3 pigment(vec3 p) {
            if (length(p) > 5.0) return vec3(0);

            float r = length(p.xz);
            vec3 blue = vec3(0.005, 0.043, 0.085);
            vec3 amber = vec3(0.81, 0.41, 0.14);
            vec3 paper = p.y > 0.0 ? blue : amber;
            vec3 ink = p.y > 0.0 ? vec3(0.56, 0.91, 1.0) : blue;

            // A calibrated border with a longer stroke every fifth division.
            if (r > 3.87) {
                float t = atan(p.z, p.x)*180.0/6.2831853;
                bool major = abs(fract(t/5.0 + 0.5) - 0.5) < 0.05;
                if (r < 3.895 || (r > (major ? 3.93 : 4.035) && abs(fract(t+0.5)-0.5) < 0.1))
                    return amber;
                return blue;
            }

            if (min(abs(p.x), abs(p.z)) < 0.014) return vec3(0.94, 0.24, 0.046);
            if (gridDistance(p.xz) < 0.021) return ink;
            if (gridDistance(5.0*p.xz) < 0.045) return mix(paper, ink, p.y > 0.0 ? 0.36 : 0.85);
            return paper*(0.88 + 0.22*fbm(32.0*p));
        }

        // Backlight the printed insert. Leave the brass to catch studio reflections.
        vec3 panel(vec3 p) {
            if (length(p) > 5.0) return lighting(p);
            if (brass(p)) return vec3(0);
            return pigment(p)*(0.26 + 0.51*smoothstep(-4.0, 4.0, p.x));
        }
    `],
    objects: [
        solid('space', {
            shape: studio,
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
                transmit: 0,
            }).with({
                emit: glsl`panel(q)`,
                diffuse: glsl`pigment(q)`,
                gloss: glsl`brass(q) ? 1.0 : 0.0`,
                specular: glsl`brass(q) ? vec3(0.95, 0.59, 0.22) : pigment(q)`,
                roughness: glsl`brass(q) ? 0.3 : 0.39`,
            }),
        }),
    ],
});
