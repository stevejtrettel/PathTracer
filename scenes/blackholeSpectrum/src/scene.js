import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';

const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.36,
    value: 0.13,
    step: 0.005,
});

const fill = knob('fill', {
    label: 'White panel',
    min: 0,
    max: 120,
    value: 0,
    step: 1,
});
const daylight = knob('daylight', {
    label: 'Room light',
    min: 0,
    max: 5,
    value: 0.1,
    step: 0.05,
});
const power = knob('power', {
    label: 'Pendants',
    min: 0,
    max: 300,
    value: 210,
    step: 1,
});

const offset = knob('offset', {
    label: 'Lamp offset',
    min: 1,
    max: 2.4,
    step: 0.01,
    value: 1.83,
});

// The pendant lights and floor belong to the same optical region.
const lamp = lib.ball({radius: 0.235}).translate([0, 1.86, 0])
    .union(lib.cylinder({
        radius: 0.115,
        halfHeight: 0.045,
        rounding: 0.018,
    }).translate([0, 2.08, 0]))
    .union(lib.cylinder({
        radius: 0.065,
        halfHeight: 0.11,
        rounding: 0.025,
    }).translate([0, 2.2, 0]))
    .union(lib.cylinder({
        radius: 0.018,
        halfHeight: 1.2,
        rounding: 0,
    }).translate([0, 3.45, 0]));
const room = lib.box({halfSize: [8, 3.7, 7.55]}).translate([0, 0.65, 1.95])
    .subtract(lamp.translate([offset, 0, 0]).rotateY(180))
    .subtract(lamp.translate([offset, 0, 0]));

export default scene({
    glsl: [glsl`
        vec3 radiance(vec3 p) {
            if (length(vec3(abs(p.x), p.yz) - vec3(${offset}, 1.86, 0)) < 0.237) {
                // The underside glows brightest, limiting spill onto the walls.
                float bulb = mix(0.025, 1.0, smoothstep(0.06, 0.17, 1.86 - p.y));
                return bulb * ${power} * (p.x < 0.0 ? vec3(1, 0, 0) : vec3(0, 1, 0));
            }

            // Large white panels light the walls and floor from both sides.
            if (abs(p.x) > 7.99 && abs(p.z) < 5.0 && p.y > -1.5)
                return vec3(${daylight});
            // The panel is part of the room boundary so curved rays can reach it.
            if (p.z > 9.49 && abs(p.x - 5.9) < 0.65 && abs(p.y - 3.25) < 0.6)
                return vec3(${fill});
            return vec3(0);
        }

        vec3 pigment(vec3 p) {
            if (p.y < -3.04) return vec3(0.65);
            if (p.y < 4.34 && length(p.xz) < 2.5) return vec3(0.06, 0.028, 0.012);
            return vec3(0.12);
        }
    `],
    objects: [
        solid('room', {
            shape: room,
            material: gradedIndex({
                // Add the two gravitational potentials before squaring.
                ior: glsl`pow(1.0
                    + ${mass}/max(length(q - vec3(1.15, 0, 0)), 1e-4)
                    + ${mass}/max(length(q + vec3(1.15, 0, 0)), 1e-4), 2.0)`,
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
