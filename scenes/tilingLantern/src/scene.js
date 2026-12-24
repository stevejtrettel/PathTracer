import {scene, shapes, surface, solid, knob, glsl, lib} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, matte, sphereLight} from '../../../js/presets/index.js';
import source from '../../shared/tilings/lanternNet.glsl?raw';

// See docs/tiling-lantern.md for the geometry of the wires and beads.
const {lanternNet} = shapes(source);
const width = knob('width', {
    label: 'Wire radius',
    min: 0.012,
    max: 0.06,
    step: 0.001,
    value: 0.036,
});
const sides = knob('sides', {
    type: 'int',
    label: 'Sides per tile',
    min: 7,
    max: 10,
    value: 7,
});
const height = knob('height', {
    label: 'Light height',
    min: 0.45,
    max: 1,
    value: 1,
});
const radius = knob('sourceRadius', {
    label: 'Source radius',
    min: 0.004,
    max: 0.08,
    step: 0.001,
    value: 0.004,
});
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
            keep: glsl`q.z < 0.98 && q.z > -0.04`,
            front: enamel.where(glsl`q.z < 0.06 || q.z > 0.95 || abs(q.z - 0.11) < 0.009`, brass),
            back: matte({diffuse: [0.029, 0.014, 0.004]}),
        }),
        solid('filigree', {
            shape: lanternNet({sides, width}),
            material: brass.where(glsl`partData.y < partData.x`, enamel),
        }),
        solid('rim', {
            shape: lib.torus({ringRadius: 1, tubeRadius: 0.025}),
            material: brass,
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
            at: [0, 0, -2.05],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: matte({diffuse: [0.56, 0.51, 0.42]}),
        }),
    ],
    lights: [
        sphereLight({
            name: 'pole',
            at: [0, 0, height],
            radius,
            power: glsl`8.5/(${radius}*${radius})`,
            color: [1, 0.53, 0.15],
        }),
        sphereLight({
            name: 'moon',
            at: [-4, -5, 5],
            radius: 1.55,
            power: 4,
            color: [0.4, 0.65, 1],
        }),
        sphereLight({
            name: 'edge',
            at: [4.5, 3, 3.5],
            radius: 1.1,
            power: 4,
            color: [0.42, 0.72, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.05, 0.08, 0.16], bottom: [0.012, 0.018, 0.035]},
    march: {epsilon: 0.00006, normalEpsilon: 0.00012, maxSteps: 500, maxDist: 300},
});
