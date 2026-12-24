import {scene, shapes, lib, solid, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, matte, sphereLight} from '../../../js/presets/index.js';
import source from '../../shared/tilings/lanternNet.glsl?raw';

const {lanternNet} = shapes(source);
// The brass wire extends a little below the hemisphere's south pole.
const amberHeight = knob('amberHeight', {
    label: 'Poincaré lamp height',
    min: 0.62,
    max: 1.3,
    step: 0.01,
    value: 0.64,
});
const blueHeight = knob('blueHeight', {
    label: 'Klein lamp height',
    min: 0.62,
    max: 1.65,
    step: 0.01,
    value: 1.12,
});
const sides = knob('sides', {
    label: 'Sides per tile',
    type: 'int',
    min: 7,
    max: 10,
    value: 7,
});
const width = knob('width', {
    label: 'Wire radius',
    min: 0.01,
    max: 0.055,
    value: 0.033,
});
const brass = metal({specular: metals.brass, roughness: 0.26});
const enamel = gloss({diffuse: [0.008, 0.11, 0.145], gloss: 0.21, roughness: 0.23});
const dark = matte({diffuse: [0.003, 0.005, 0.009]});
const stone = matte({
    diffuse: glsl`vec3(0.56, 0.54, 0.49)*(0.93 + 0.14*fbm(4.0*q))`,
});
const hoop = (ringRadius, tubeRadius) => lib.torus({ringRadius, tubeRadius});
const cylinder = (radius, halfHeight) =>
    lib.cylinder({radius, halfHeight, rounding: 0}).rotateX(90);
const radius = 0.55;
const poleHeight = glsl`(${amberHeight} + ${radius})`;
const sunHeight = 500;
const left = -1.19;
const right = 1.19;
const net = lanternNet({sides, width}).scale(radius);

function apparatus(name, x, height){
    return [
        solid(name + 'Net', {
            at: [x, 0, height],
            shape: net,
            material: brass.where(glsl`partData.y < partData.x`, enamel),
        }),
        solid(name + 'Band', {
            at: [x, 0, glsl`${height} - ${0.02*radius}`],
            shape: hoop(radius, 0.027*radius),
            material: brass,
        }),
    ];
}

export default scene({
    objects: [
        ...apparatus('poincare', left, amberHeight),
        ...apparatus('klein', right, blueHeight),
        solid('hood', {
            at: [left, 0, amberHeight],
            shape: lib.ball({radius: radius + 0.012}).shell(0.006)
                .subtract(lib.halfSpace({normal: [0, 0, 1]})),
            material: enamel
                .where(glsl`q.z < 0.035 || abs(q.z - 0.06) < 0.005`, brass)
                .where(glsl`length(q) < ${radius + 0.012}`, dark),
        }),
        solid('socket', {
            at: [left, 0, glsl`${poleHeight} + 0.08`],
            shape: cylinder(0.075, 0.064),
            material: brass,
        }),
        solid('cord', {
            at: [left, 0, glsl`${poleHeight} + 1.144`],
            shape: cylinder(0.009, 1),
            material: dark,
        }),
        // The open shade admits the distant light from above.
        solid('shade', {
            at: [right, 0, glsl`${blueHeight} + 0.096`],
            shape: cylinder(radius + 0.024, 0.096).subtract(cylinder(radius, 0.11)),
            material: enamel,
        }),
        solid('lip', {
            at: [right, 0, glsl`${blueHeight} + 0.192`],
            shape: hoop(radius + 0.012, 0.015),
            material: brass,
        }),
        ...[-1, 1].map(sign => solid(sign < 0 ? 'innerCord' : 'outerCord', {
            at: [right + sign*(radius + 0.012), 0, glsl`${blueHeight} + 1.2`],
            shape: cylinder(0.008, 1),
            material: dark,
        })),
        // An overhead aperture limits the blue beam to the open shade.
        solid('screen', {
            at: [right, 0, 5],
            shape: lib.box({halfSize: [10, 10, 0.02]})
                .subtract(cylinder(radius, 0.08)),
            material: dark,
        }),
        solid('table', {
            at: [-0.4, 0, -0.118],
            shape: lib.box({halfSize: [3.45, 2.05, 0.1]}).round(0.018),
            material: stone,
        }),
    ],
    lights: [
        sphereLight({
            name: 'pole',
            at: [left, 0, poleHeight],
            radius: 0.002,
            power: 425000,
            color: [1, 0.54, 0.17],
        }),
        sphereLight({
            name: 'sun',
            at: [right, 0, sunHeight],
            radius: 1.2,
            power: 155000,
            color: [0.26, 0.68, 1],
        }),
        sphereLight({name: 'key', at: [-3, -4, 4], radius: 1.5, power: 1.1}),
        sphereLight({
            name: 'edge',
            at: [4, -1.5, 1.95],
            radius: 0.85,
            power: 1.9,
            color: [0.55, 0.8, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.072, 0.1, 0.15], bottom: [0.014, 0.023, 0.04]},
    march: {epsilon: 0.000025, normalEpsilon: 0.00005, maxSteps: 600, maxDist: 550},
});
