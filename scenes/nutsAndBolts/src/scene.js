import {scene, solid, profile, lib, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {metal, metals, walnut, windowRoom} from '../../../js/presets/index.js';
import source from './thread.glsl?raw';

// Bolts, nuts and washers on a workbench. The threads are real: turn the
// nut and it travels along the bolt.

const {threadedRod} = shapes(source);

const turns = knob('nutTurns', {
    label: 'Turn the nut',
    min: -7,
    max: 7,
    step: 0.05,
    value: 2.5,
});

// One thread size for everything, so any nut fits any bolt.
const thread = 0.25;        // radius over the crests
const pitch = 0.09;         // climb in one turn
const flats = 0.42;         // from the axis to a flat of the hexagon
const headHeight = 0.32;
const nutHeight = 0.4;

// A hexagonal blank standing on y = 0. Cutting it with a ball that just
// misses the flats takes the sharp corners off both faces, as on a real nut.
const corner = flats/Math.cos(Math.PI/6);
function hexagon(height){
    return profile.polygon({sides: 6, radius: corner})
        .extrude(height/2)
        .rotateX(90)
        .intersect(lib.ball({radius: 0.96*Math.hypot(corner, height/2)}))
        .translate([0, height/2, 0]);
}

// A bolt stands on its head: head, then a smooth shank, then thread.
// The thread is centered at threadAt, which the nut needs to know.
function bolt(shank, threaded){
    const threadAt = headHeight + shank + threaded/2;
    const plain = lib.cylinder({radius: thread, halfHeight: shank/2 + 0.01, rounding: 0})
        .translate([0, headHeight + shank/2, 0]);
    const rod = threadedRod({radius: thread, pitch, halfLength: threaded/2})
        .translate([0, threadAt, 0]);
    return {shape: hexagon(headHeight).union(plain).union(rod), threadAt};
}
const long = bolt(0.8, 1.5);
const short = bolt(0, 1.3);

// A nut is a hexagon with a thread cut through it, a hair looser than the bolt.
const nut = hexagon(nutHeight)
    .translate([0, -nutHeight/2, 0])
    .subtract(threadedRod({radius: thread + 0.012, pitch, halfLength: 1}));

const washer = lib.cylinder({radius: 0.56, halfHeight: 0.028, rounding: 0.008})
    .subtract(lib.cylinder({radius: thread + 0.03, halfHeight: 1, rounding: 0}));

const zinc = metal({specular: [0.78, 0.8, 0.83], roughness: 0.2});
const brass = metal({specular: metals.brass, roughness: 0.17});
const blackOxide = metal({specular: [0.1, 0.1, 0.11], roughness: 0.2});

// The short bolt lies on one flat of its head, tipped until the end of
// the thread touches the bench.
const lying = solid('lying', {shape: short.shape, material: blackOxide})
    .rotateZ(-90 - 7)
    .rotateY(28)
    .translate([0.75, flats + 0.02, 1.35]);

export default scene({
    objects: [
        solid('standing', {
            at: [-0.75, 0.001, -0.2],
            rotate: {axis: [0, 1, 0], angle: 17},
            shape: long.shape,
            material: zinc,
        }),
        // Moving a nut one pitch along the thread takes exactly one turn,
        // so the same slider sets its height and its angle.
        solid('nut', {shape: nut, material: brass})
            .rotateY(glsl`-360.*${turns}`)
            .rotateY(17)
            .translate([-0.75, glsl`${long.threadAt} + ${pitch}*${turns}`, -0.2]),
        lying,
        solid('looseNut', {
            at: [1.0, nutHeight/2 + 0.001, -0.9],
            rotate: {axis: [0, 1, 0], angle: 40},
            shape: nut,
            material: zinc,
        }),
        solid('brassNut', {
            at: [-2.1, nutHeight/2 + 0.001, 1.0],
            rotate: {axis: [0, 1, 0], angle: 11},
            shape: nut,
            material: brass,
        }),
        solid('washers', {
            shape: washer.translate([2.2, 0.029, 0.5])
                .union(washer.translate([2.3, 0.087, 0.42]))
                .union(washer.translate([-0.55, 0.029, 1.6])),
            material: zinc,
        }),
    ],
    environment: windowRoom({
        table: walnut({scale: 1.5, figure: 0.4, pigment: [0.7, 0.68, 0.66], roughness: 0.4}),
        power: 7,
        fill: 2.8,
        windowZ: -1.6,
    }),
    march: {epsilon: 0.0001},
});
