import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';

const mass = knob('mass', {label: 'Mass', min: 0, max: 0.5, value: 0.26, step: 0.005});

// Two perpendicular families of wire cross in a single plane. Light can
// pass between the wires and meet the mesh again behind the shadow.
const wires = lib.cylinder({radius: 0.014, halfHeight: 7.3, rounding: 0})
    .rotateX(90).repeat({spacing: 0.45, limit: [16, 0, 0]});
// Trim only the outer edge. The central wires continue to the origin.
const mesh = wires.union(wires.rotateY(90))
    .intersect(lib.cylinder({radius: 7.2, halfHeight: 0.018, rounding: 0.012}));

export default scene({
    glsl: [glsl`
        vec3 skyLight(vec3 p) {
            vec3 n = normalize(p);
            float dust = fbm(8.0*n) + 0.32*fbm(47.0*n);
            float band = exp(-5.0*abs(n.y + 0.5*n.x - 0.18 + 0.22*(dust-0.5)));
            vec3 sky = vec3(0.003, 0.008, 0.018) + vec3(0.025, 0.071, 0.115)*band*dust*dust;
            vec3 cell = 130.0*n;
            float seed = fieldHash(floor(cell));
            float star = smoothstep(0.955, 1.0, seed)*exp(-70.0*dot(fract(cell)-0.5, fract(cell)-0.5));
            return sky + 6.0*star*vec3(0.77, 0.89, 1);
        }

        vec3 filament(vec3 p) {
            float r = length(p);
            if (r > 8.0) return skyLight(p);
            // The wire glows hottest at the bright ring and cools on either side.
            const float ring = 0.92;
            float heat = exp(-1.18*abs(r-ring));
            vec3 hot = vec3(2.9, 0.4, 0.045) + vec3(1, 1.7, 0.6)*pow(heat, 4.0);
            // A narrow highlight runs along the top and bottom of each wire.
            float stripe = smoothstep(0.005, 0.014, abs(p.y));
            vec3 cool = vec3(0.032, 0.17, 0.29)*smoothstep(2.0, 5.0, r);
            // Fade the warm emission to black at the center. The wires continue
            // through it. This is an artistic choice, independent of the ray bending.
            float fade = smoothstep(0.0, ring, r);
            return (0.25 + 1.7*stripe)*(fade*heat*hot + cool);
        }
    `],
    objects: [
        solid('space', {
            shape: lib.ball({radius: 24}).subtract(mesh),
            material: gradedIndex({
                ior: glsl`pow(1.0 + ${mass}/max(length(q), 1e-4), 2.0)`,
                transmit: 0,
            }).with({emit: glsl`filament(q)`, diffuse: [0, 0, 0], specular: [0, 0, 0]}),
        }),
    ],
    march: {maxSteps: 950},
});
