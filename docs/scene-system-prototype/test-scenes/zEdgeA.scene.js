import {scene, object, group, sheet, lib, knob, glsl, clip, material, choose, variety, varieties, round, shell, displace, carve} from '../../../js/scenegen/index.js';
import {room, sphereLight, matte, gloss, glass, fbm2Height} from '../../../js/presets/index.js';

const clay = () => matte({diffuse: [0.7, 0.7, 0.7]});
const graded = () => material({surf: {transmit: 1.0}, interior: {ior: glsl`1.0 + 0.4*exp(-dot(q, q))`}});
const studio = () => [
    sphereLight({name: 'lamp', at: [-4.0, 8.5, 5.0], radius: 1.4, color: [1.0, 0.95, 0.88], power: 30}),
    room({center: [0.0, 6.0, 0.0], half: [10.0, 6.0, 10.0], knobs: {roomLight: {max: 3, value: 1.0}}}),
];

export default scene({objects: [
    //rotate + uneven scale + round
    object('a', {at: [-4.0, 1.9, -1.5], rotate: {axis: [0, 1, 1], angle: 25}, scale: [1.5, 1.0, 0.7],
                 shape: round(lib.box({halfSize: [0.8, 0.8, 0.8]}), {r: 0.2}), material: clay()}),
    //uneven scale + shell, cut open
    object('b', {at: [3.6, 1.0, -2.6], scale: [2.0, 1.0, 1.0],
                 shape: clip(shell(lib.sphere({radius: 0.8}), {thickness: 0.1}), {to: lib.plane({normal: [0, 1, 0]}), at: [0, 0.3, 0]}),
                 material: gloss({diffuse: [0.78, 0.26, 0.22], gloss: 0.1, roughness: 0.2})}),
    //displace with a negative amp
    object('c', {at: [-0.6, 1.2, 0.6], shape: displace(lib.sphere({radius: 1.0}), {by: fbm2Height('bumpsN', 4), amp: -0.3}), material: clay()}),
    //displace with a knob amp that can go negative
    object('e', {at: [3.2, 1.5, 1.8], shape: displace(lib.sphere({radius: 1.0}),
                 {by: fbm2Height('bumpsK', 4), amp: knob('ampK', {min: -0.5, max: 0.5, value: 0.1})}), material: clay()}),
    //an expression in a cutter position; a choice with a glass branch
    object('f', {at: [-2.2, 1.0, 3.2], shape: clip(lib.sphere({radius: 1.0}), {to: lib.plane({normal: [0, 1, 0]}), at: [0, glsl`0.5*sin(1.0)`, 0]}),
                 material: choose([glsl`q.x > 0.0`, glass({absorb: [0.2, 0.05, 0.3], ior: 1.5})], matte({diffuse: [0.1, 0.2, 0.8]}))}),
    //a knob in a position; an int knob as a radius
    object('g', {at: [0.9, knob('lift', {min: 0, max: 2, value: 0.85}), 3.6],
                 shape: lib.sphere({radius: knob('ik', {type: 'int', min: 1, max: 3, value: 1})}), material: clay()}),
    ...studio(),
]});
