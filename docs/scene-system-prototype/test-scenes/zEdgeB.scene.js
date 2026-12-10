import {scene, object, group, sheet, lib, knob, glsl, clip, material, choose, variety, varieties, round, shell, displace, carve} from '../../../js/scenegen/index.js';
import {room, sphereLight, matte, gloss, glass, fbm2Height} from '../../../js/presets/index.js';

const clay = () => matte({diffuse: [0.7, 0.7, 0.7]});
const graded = () => material({surf: {transmit: 1.0}, interior: {ior: glsl`1.0 + 0.4*exp(-dot(q, q))`}});
const studio = () => [
    sphereLight({name: 'lamp', at: [-4.0, 8.5, 5.0], radius: 1.4, color: [1.0, 0.95, 0.88], power: 30}),
    room({center: [0.0, 6.0, 0.0], half: [10.0, 6.0, 10.0], knobs: {roomLight: {max: 3, value: 1.0}}}),
];

export default scene({objects: [
    //a rotated, scaled group, one region a curved-light medium
    group('g', {at: [-4.0, 2.2, -1.5], rotate: {axis: [0, 0, 1], angle: 30}, scale: [2, 2, 2],
        sdf: glsl`core = length(q) - 0.5; rind = max(max(length(q) - 1.0, -core), q.y);`,
        bound: glsl`length(q) - 2.2`,
        regions: {core: {material: graded()}, rind: {material: clay()}}}),
    //a rotated curved-light medium
    object('lens', {at: [-0.6, 1.2, 0.6], rotate: {axis: [0, 0, 1], angle: 30}, shape: lib.box({halfSize: [1, 0.5, 0.5]}), material: graded()}),
    //a sheet whose faces are a choice and a hand-written body
    sheet('film', {at: [3.2, 1.5, 1.8], shape: lib.sphere({radius: 1}),
        front: choose([glsl`q.y > 0.0`, matte({diffuse: [1, 0, 0]})], clay()),
        back:  glsl`
            Material m = defaultMaterial();
            m.surf.diffuse = vec3(0.5 + 0.5*sin(q.x));
            return m;
        `}),
    //carve over a shape that has its own seed parameter, scaled down
    object('cg', {at: [3.6, 0.6, -2.6], scale: [0.4, 0.4, 0.4], bound: glsl`length(q) - 2.5`,
        shape: carve(lib.cubeGrid({spacing: 1, barHalf: 0.3, bevel: 0.05, height: 3, clumpFreq: 0.1,
                                   jitter: 0.5, contrast: 2, seed: 7, tiles: [3, 3]}), {seed: 2}), material: clay()}),
    //a whole cutter position as one expression
    object('h', {at: [-2.2, 1.0, 3.2], shape: clip(lib.sphere({radius: 1}), {to: lib.plane({normal: [0, 1, 0]}), at: glsl`vec3(0.0, sin(1.0) - 0.5, 0.0)`}), material: clay()}),
    ...studio(),
]});
