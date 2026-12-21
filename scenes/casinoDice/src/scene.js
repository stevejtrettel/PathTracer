import {scene, solid, group, lib, trace, glsl} from '../../../js/scenegen/index.js';
import {glass, gloss, matte, quadLight, sphereLight} from '../../../js/presets/index.js';

// Two casino dice and a few chips on green baize.

// Where the spots sit on a face, in thirds of the way to the edge.
const spots = {
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
    5: [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]],
    6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
};

// Lay a number out on the top face, then turn that face into place.
// Opposite faces add to seven.
const half = 0.5;
const disk = lib.cylinder({radius: 0.088, halfHeight: 0.02, rounding: 0});
const top = n => spots[n]
    .map(([u, v]) => disk.translate([0.27*u, half, 0.27*v]))
    .reduce((a, b) => a.union(b));
const drilled = [
    top(1),
    top(6).rotateX(180),
    top(2).rotateX(90),
    top(5).rotateX(-90),
    top(3).rotateZ(90),
    top(4).rotateZ(-90),
].reduce((a, b) => a.union(b));

// The spots are drilled out and filled level with white paint.
const cube = lib.box({halfSize: [half - 0.008, half - 0.008, half - 0.008]}).round(0.008);
const acetate = glass({ior: 1.49, tint: [0.93, 0.07, 0.09], depth: 1, roughness: 0.004});
const die = group('die', [
    solid('paint', {
        shape: drilled.intersect(cube).round(-0.001),
        material: gloss({diffuse: [0.9, 0.9, 0.86], gloss: 0.04, roughness: 0.3}),
    }),
    solid('body', {
        shape: cube.subtract(drilled),
        material: acetate,
    }),
]);

// A clay chip with six white edge inserts and a pale ring on its face.
const chip = lib.cylinder({radius: 0.62, halfHeight: 0.045, rounding: 0.012});
const angle = glsl`atan(q.z, q.x)`;
const rim = glsl`length(q.xz)`;
function chips(name, color, [x, z], count, turn){
    const clay = gloss({diffuse: color, gloss: 0.035, roughness: 0.42});
    const white = clay.with({diffuse: [0.82, 0.8, 0.74]});
    return Array.from({length: count}, (_, i) => solid(name + i, {
        at: [x + 0.02*Math.sin(5*i), 0.046 + 0.091*i, z + 0.02*Math.cos(3*i)],
        rotate: {axis: [0, 1, 0], angle: turn + 23*i},
        shape: chip,
        material: clay
            .where(glsl`${rim} > 0.5 && cos(6.*${angle}) > 0.55`, white)
            .where(glsl`abs(${rim} - 0.41) < 0.012`, white),
    }));
}

const baize = matte({
    diffuse: glsl`vec3(0.012, 0.16, 0.07)*(0.75 + 0.5*fbm(90.*q))`,
});

export default scene({
    objects: [
        die.rotateY(28).translate([-0.55, half + 0.001, 0.75]),
        die.rotateX(90).rotateY(-37).translate([0.95, half + 0.001, 0.1]),
        ...chips('black', [0.02, 0.02, 0.024], [-1.5, -1.9], 5, 10),
        ...chips('blue', [0.02, 0.07, 0.3], [0.0, -2.3], 3, 40),
        ...chips('loose', [0.02, 0.07, 0.3], [1.55, -1.75], 1, 75),
    ],
    lights: [
        quadLight({
            name: 'lamp', at: [-1, 5.5, -1],
            u: [1.6, 0, 0], v: [0, 0, 1.6],
            power: 9, color: [1, 0.86, 0.68],
        }),
        quadLight({
            name: 'bar', at: [5, 2.2, -5],
            u: [2.4, 0, 2.4], v: [0, 0.5, 0],
            power: 5, color: [0.75, 0.85, 1],
        }),
        quadLight({
            name: 'front', at: [5.5, 3, 5.5],
            u: [1.5, 0, -1.5], v: [0, 1.6, 0],
            power: 3.5,
        }),
        sphereLight({name: 'pin', at: [-4.5, 2.4, 3.5], radius: 0.3, power: 40}),
    ],
    environment: trace.halfSpace('table', {normal: [0, 1, 0], material: baize}),
    sky: {type: 'gradient', top: [0.05, 0.045, 0.04], bottom: [0.012, 0.01, 0.008]},
});
