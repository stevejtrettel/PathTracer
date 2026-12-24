import {scene, solid, profile, glsl, knob, trace} from '../../../js/scenegen/index.js';
import {gloss, light, quadLight} from '../../../js/presets/index.js';
import {sphere, center, crystal, foot} from '../../shared/optics/paperweight.js';

const power = knob('power', {label: 'Disk glow', min: 0, max: 60, value: 14, step: 0.5});

// A wedge rolled around the axis gives the glowing gas a soft outer edge.
const disk = profile.triangle({a: [0.255, -0.019], b: [0.565, 0], c: [0.255, 0.019]})
    .round(0.004).revolve().rotateZ(26);

const slate = gloss({
    diffuse: glsl`vec3(0.027, 0.041, 0.05)*(0.68 + 0.62*fbm(5.0*q))`,
    gloss: 0.12, roughness: 0.24,
});

export default scene({
    glsl: [glsl`
        // Warm windows across the street, well behind the focus plane.
        vec3 dusk(vec2 p) {
            vec2 cell = p*vec2(3.0, 2.0);
            float lit = fieldHash(vec3(floor(cell), 21.0));
            vec2 pane = abs(fract(cell) - 0.5);
            vec3 sky = vec3(0.015, 0.054, 0.078)*exp(-0.5*abs(p.x+3.0));
            if (lit > 0.84 && pane.x < 0.18 && pane.y < 0.14)
                return sky + vec3(0.86, 0.39, 0.13)*lit;
            return sky;
        }
    `],
    objects: [
        foot('base', 0),
        // The gas and glass share an index field. Only the length of the
        // curved path through the gas determines how much light it adds.
        solid('disk', {
            at: center(0),
            shape: disk,
            material: crystal.with({glow: glsl`${power}*vec3(1, 0.205, 0.032)`}),
        }),
        solid('paperweight', {
            at: center(0),
            shape: sphere.subtract(disk),
            material: crystal,
        }),
    ],
    environment: [
        trace.halfSpace('slate', {normal: [0, 1, 0], material: slate}),
        trace.quad('dusk', {
            at: [0, 4, -8], u: [14, 0, 0], v: [0, 5, 0],
            material: light({emit: glsl`dusk(q.xy)`}),
        }),
    ],
    lights: [
        quadLight({name: 'softbox', at: [-2, 4, 3], u: [0.75, 0, 0.5], v: [0, 1, 0],
            color: [1, 0.89, 0.77], power: 0.84}),
        quadLight({name: 'rim', at: [-3.7, 2.4, -3], u: [0.14, 0, -0.14], v: [0, 2.3, 0],
            color: [0.45, 0.77, 1], power: 1.05}),
        quadLight({name: 'strip', at: [3, 2, -1], u: [0, 0, 0.095], v: [0, 1.85, 0],
            color: [1, 0.64, 0.28], power: 2.6}),
    ],
    sky: {type: 'gradient', top: [0.046, 0.062, 0.09], bottom: [0.005, 0.006, 0.01]},
    march: {epsilon: 0.0001, maxSteps: 650},
});
