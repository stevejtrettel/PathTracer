import {scene, group, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, light, metal, metals, studio, walnut} from '../../../js/presets/index.js';

const tilt = knob('headTilt', {
    label: 'Head tilt',
    min: -85,
    max: 0,
    value: -32,
});
const size = knob('smallLamp', {
    label: 'Right lamp size',
    min: 0.4,
    max: 1,
    value: 0.69,
});

const brass = metal({specular: metals.brass, roughness: 0.19});
const enamel = gloss({diffuse: [0.012, 0.16, 0.17], gloss: 0.09, roughness: 0.16});
const dome = lib
    .ball({radius: 0.64})
    .shell(0.022)
    .intersect(lib.halfSpace({normal: [0, -1, 0]}));

// The hinge runs through the center of the rim. The bulb tilts with the shade.
const head = group('head', [
    solid('shade', {
        shape: dome,
        material: enamel,
    }),
    solid('rim', {
        shape: lib.torus({ringRadius: 0.64, tubeRadius: 0.031}).rotateX(90),
        material: brass,
    }),
    solid('bulb', {
        at: [0, 0.075, 0],
        shape: lib.ball({radius: 0.28}),
        material: light({emit: [8, 4.2, 1.65]}),
    }),
]);

// Build one lamp with the bottom of its base at the origin.
const stand = lib
    .cylinder({radius: 0.045, halfHeight: 0.84, rounding: 0})
    .translate([-0.47, 1, 0])
    .union(lib.capsule({a: [-0.56, 1.84, 0], b: [-0.26, 1.84, 0], radius: 0.078}))
    .union(lib.cylinder({radius: 0.11, halfHeight: 0.075, rounding: 0.015})
        .translate([-0.47, 0.21, 0]));

const lamp = group('lamp', [
    solid('base', {
        at: [0, 0.10, 0],
        shape: lib.cylinder({radius: 0.74, halfHeight: 0.1, rounding: 0.045}),
        material: walnut({scale: 1.2, roughness: 0.23}),
    }),
    solid('stand', {
        shape: stand,
        material: brass,
    }),
    head.rotateX(tilt).translate([0.38, 1.84, 0]),
]);

export default scene({
    objects: [
        lamp.rotateY(38).translate([-1.35, 0, -0.18]),
        lamp.scale(size).rotateY(-32).translate([0.87, 0, 0.34]),
    ],
    environment: studio({color: [0.14, 0.115, 0.11]}),
});
