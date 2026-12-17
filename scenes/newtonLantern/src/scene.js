// A pendant pierced by slow orbits or a single basin of Newton’s method for z³ − 1.
// The light inside casts the warm pattern on the plaster.
import {scene, surface, solid, knob, glsl, lib} from '../../../js/scenegen/index.js';
import {newtonCubic, gloss, metal, metals, matte, sphereLight} from '../../../js/presets/index.js';

const turn = knob('shadeTurn', {
    label: 'Turn shade (degrees)',
    min: -180,
    max: 180,
    step: 1,
    value: -22,
});
const zoom = knob('mapScale', {
    label: 'Basin scale',
    min: 0.25,
    max: 3,
    value: 1.65,
});
const lace = knob('lace', {label: 'Open slow orbits', type: 'bool', value: true});
const steps = knob('threshold', {
    label: 'Lace threshold',
    type: 'int',
    min: 5,
    max: 16,
    value: 10,
});
const opening = knob('opening', {
    type: 'int',
    label: 'Open basin',
    min: 0,
    max: 2,
    value: 0,
});
const bulb = knob('bulbRadius', {
    label: 'Source radius',
    min: 0.01,
    max: 0.12,
    step: 0.002,
    value: 0.016,
});
const power = knob('lampPower', {
    label: 'Lamp power',
    min: 0,
    max: 6,
    value: 2,
});

const brass = metal({specular: metals.brass, gloss: 0.64, roughness: 0.24});
const blue = gloss({diffuse: [0.023, 0.15, 0.17], gloss: 0.18, roughness: 0.26});
const inside = matte({diffuse: [0.42, 0.145, 0.023]});
const orbit = newtonCubic(glsl`${zoom}*shadeMap(q)`, 36);

const cap = (name, z, radius, height, material) => solid(name, {
    at: [0, 0, z],
    shape: lib.cylinder({radius, halfHeight: height, rounding: 0}).rotate([1, 0, 0], 90),
    material,
});

export default scene({
    glsl: [glsl`
        // Tilt the chart toward the floor before stereographic projection.
        vec2 shadeMap(vec3 q){
            vec2 uv = vec2(q.x, 0.8*q.z - 0.6*q.y);
            return uv/max(1.e-7, length(q) - 0.8*q.y - 0.6*q.z);
        }

        bool onShade(NewtonOrbit orbit){
            return ${lace} ? orbit.steps < ${steps} : orbit.root != ${opening};
        }
    `],
    objects: [
        surface('shade', {
            shape: lib.ball({radius: 0.92}),
            rotate: {axis: [0, 0, 1], angle: turn},
            keep: glsl`abs(q.z) > 0.895 || onShade(${orbit})`,
            front: blue.where(glsl`abs(q.z) > 0.876 || abs(abs(q.z) - 0.835) < 0.006`, brass),
            back: inside,
        }),
        cap('collar', 0.963, 0.145, 0.043, brass),
        cap('socket', 1.085, 0.09, 0.078, blue),
        cap('crown', 1.177, 0.102, 0.013, brass),
        cap('cord', 2.69, 0.017, 1.499, matte({diffuse: [0.026, 0.018, 0.012]})),
        solid('finial', {
            at: [0, 0, -0.98],
            shape: lib.ball({radius: 0.059}),
            material: brass,
        }),
        solid('plaster', {
            at: [0, 0, -1.6],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: matte({diffuse: [0.48, 0.43, 0.35]}),
        }),
    ],
    lights: [
        // Keep total flux constant as the penumbra changes.
        sphereLight({
            name: 'wick',
            at: [0, 0, 0],
            radius: bulb,
            power: glsl`(${power}/(${bulb}*${bulb}))`,
            color: [1, 0.48, 0.12],
        }),
        sphereLight({name: 'moon', at: [-3, -2, 3], radius: 1.55, power: 2.2, color: [0.36, 0.63, 1]}),
    ],
    sky: {type: 'gradient', top: [0.105, 0.18, 0.30], bottom: [0.012, 0.018, 0.035]},
    march: {epsilon: 0.000075, normalEpsilon: 0.00015, maxSteps: 600, maxDist: 32},
});
