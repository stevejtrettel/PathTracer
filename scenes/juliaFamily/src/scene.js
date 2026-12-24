import {scene, surface, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {juliaStack, julia, gloss, metal, metals, sphereLight} from '../../../js/presets/index.js';

const t = knob('section', {
    label: 'Fraction along path',
    min: 0,
    max: 1,
    step: 0.001,
    value: 1,
});
const end = knob('endpoint', {
    type: 'vec2',
    label: 'Final parameter',
    min: -1.5,
    max: 1.5,
    step: 0.001,
    value: [-0.123, 0.745],
});
const iterations = knob('iterations', {
    type: 'int',
    label: 'Iterations',
    min: 3,
    max: 8,
    value: 7,
});

// Height runs from -1 to 1 as the parameter travels from zero to the endpoint.
const half = glsl`0.5*${end}`;
const height = glsl`(2.0*${t} - 1.0)`;
const parameter = glsl`${t}*${end}`;
const orbit = julia(glsl`q.xy`, parameter, 64);
const gold = metal({specular: metals.gold, gloss: 0.64, roughness: 0.23});
const glaze = gloss({
    diffuse: glsl`mix(vec3(0.005, 0.035, 0.095), vec3(0.035, 0.52, 0.42), 0.5 + 0.5*q.z)`,
    gloss: 0.14,
    roughness: 0.24,
}).where(glsl`abs(q.z - ${height}) < 0.018 || abs(fract(2.0*q.z + 0.5) - 0.5) < 0.009`, gold);
// Inside the finite cut, mark seeds that survive a longer orbit test.
const ivory = gloss({diffuse: [0.9, 0.77, 0.55], gloss: 0.06, roughness: 0.3})
    .where(glsl`!${orbit}.escaped`, gloss({diffuse: [0.008, 0.12, 0.15]}));

export default scene({
    objects: [
        surface('family', {
            shape: juliaStack({center: half, slope: half, iterations}),
            clip: lib.ball({radius: 3}).modify(glsl`max(d, max(q.z - ${height}, -1.0 - q.z))`),
            front: glaze,
            back: glaze,
        }),
        surface('section', {
            at: [0, 0, height],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            keep: glsl`quadraticLevel(q.xy, ${parameter}, 0.0, false, ${iterations}) <= 0.0`,
            front: ivory,
            back: ivory,
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-4, -3, 5], radius: 2, power: 6}),
        sphereLight({name: 'rim', at: [5, 1, 3], radius: 1.7, power: 9, color: [0.7, 0.9, 1]}),
    ],
    sky: {type: 'gradient', top: [0.052, 0.071, 0.11], bottom: [0.11, 0.14, 0.2]},
    march: {epsilon: 0.00002, normalEpsilon: 0.00005, maxSteps: 1200, maxDist: 24},
});
