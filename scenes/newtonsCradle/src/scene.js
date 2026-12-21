import {scene, solid, group, profile, lib} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, matte, walnut, windowRoom} from '../../../js/presets/index.js';

// Newton's cradle at rest: five steel balls hanging in a row, just touching.

const radius = 0.4;      // of a ball
const rail = 3.9;        // height of the two rails
const drop = 3.1;        // from the rails down to a ball's center
const apart = 0.85;      // each rail's distance from the middle
const steel = metal({specular: metals.chrome, roughness: 0.03});

// Trace the outline of a rounded rectangle, then thicken it into a rod.
const arch = profile.box({halfSize: [2.45, 2.1], rounding: 0.55})
    .shell(0.001)
    .extrude(0.001)
    .round(0.055)
    .translate([0, rail - 2.1, 0]);

// A pendulum hangs from the origin: two threads run from the rails to an
// eyelet on top of the ball. Turning it about z swings the ball.
const eye = [0, -drop + radius + 0.03, 0];
const thread = z => lib.capsule({a: [0, 0, z], b: eye, radius: 0.009});
const pendulum = group('pendulum', [
    solid('ball', {
        at: [0, -drop, 0],
        shape: lib.ball({radius}),
        material: steel,
    }),
    solid('eyelet', {
        at: eye,
        shape: lib.cylinder({radius: 0.035, halfHeight: 0.035, rounding: 0.01}),
        material: steel,
    }),
    solid('threads', {
        shape: thread(apart).union(thread(-apart)),
        material: matte({diffuse: [0.75, 0.74, 0.7]}),
    }),
]);
const hang = (i, swing = 0) => pendulum
    .rotateZ(-swing)
    .translate([(i - 2)*(2*radius + 0.002), rail, 0]);

export default scene({
    objects: [
        hang(0), hang(1), hang(2), hang(3), hang(4),
        solid('frame', {
            shape: arch.translate([0, 0, apart]).union(arch.translate([0, 0, -apart])),
            material: steel,
        }),
        solid('base', {
            at: [0, 0.13, 0],
            shape: lib.box({halfSize: [2.8, 0.1, 1.25]}).round(0.03),
            material: gloss({diffuse: [0.012, 0.012, 0.014], gloss: 0.06, roughness: 0.05}),
        }),
    ],
    environment: windowRoom({
        table: walnut({scale: 1.5, figure: 0.4, gloss: 0.07, roughness: 0.3}),
        power: 6,
        fill: 3,
        windowZ: -1.5,
    }),
    march: {epsilon: 0.0002},
});
