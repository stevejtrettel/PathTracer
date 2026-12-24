import {scene, surface, solid, knob, glsl, lib} from '../../../js/scenegen/index.js';
import {julia, gloss, metal, metals, matte, sphereLight} from '../../../js/presets/index.js';

const parameter = knob('parameter', {
    type: 'vec2',
    label: 'Julia parameter',
    min: -1.5,
    max: 1.5,
    step: 0.001,
    value: [-0.123, 0.745],
});
const radius = knob('sourceRadius', {
    label: 'Source radius',
    min: 0.004,
    max: 0.08,
    step: 0.001,
    value: 0.005,
});
const offset = knob('offset', {
    label: 'Projection offset',
    min: 0,
    max: 1.4,
    value: 0.96,
});

// A ray from the north pole meets the floor at 3.2 times these coordinates.
const chart = glsl`(q.xy/max(0.001, length(q) - q.z) - vec2(0.72, -0.694)*${offset})*2.1`;
const orbit = julia(chart, parameter, 36);
const brass = metal({specular: metals.brass, gloss: 0.62, roughness: 0.25});
const enamel = gloss({diffuse: [0.012, 0.17, 0.19], gloss: 0.21, roughness: 0.21});
const cap = (name, z, r, height, material) => solid(name, {
    at: [0, 0, z],
    shape: lib.cylinder({radius: r, halfHeight: height, rounding: 0}).rotate([1, 0, 0], 90),
    material,
});

export default scene({
    objects: [
        surface('globe', {
            shape: lib.ball({radius: 1}),
            keep: glsl`q.z < 0.98 && ${orbit}.escaped`,
            front: enamel.where(glsl`abs(q.z) > 0.96 || abs(q.z + 0.55) < 0.008 || ${orbit}.steps >= 6`, brass),
            back: matte({diffuse: [0.09, 0.036, 0.009]}),
        }),
        solid('collar', {
            at: [0, 0, 1.04],
            shape: lib.cylinder({radius: 0.21, halfHeight: 0.06, rounding: 0})
                .subtract(lib.cylinder({radius: 0.19, halfHeight: 0.08, rounding: 0}))
                .rotateX(90),
            material: brass,
        }),
        cap('hood', 1.16, 0.21, 0.06, brass),
        cap('socket', 1.31, 0.123, 0.09, enamel),
        cap('crown', 1.42, 0.14, 0.02, brass),
        cap('cord', 4.44, 0.018, 3, matte({diffuse: [0.023, 0.018, 0.012]})),
        solid('plaster', {
            at: [0, 0, -2.2],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: matte({diffuse: [0.56, 0.51, 0.42]}),
        }),
    ],
    lights: [
        sphereLight({
            name: 'pole',
            at: [0, 0, 1],
            radius,
            power: glsl`24.0/(${radius}*${radius})`,
            color: [1, 0.53, 0.15],
        }),
        sphereLight({name: 'moon', at: [-4, -3, 5], radius: 1.55, power: 4, color: [0.4, 0.65, 1]}),
    ],
    sky: {type: 'gradient', top: [0.065, 0.11, 0.22], bottom: [0.012, 0.018, 0.035]},
    march: {epsilon: 0.00006, normalEpsilon: 0.00012, maxSteps: 500, maxDist: 36},
});
