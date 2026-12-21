import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, walnut, windowRoom} from '../../../js/presets/index.js';

// A game of dominoes in bone and ebony, pinned with brass.

const age = knob('age', {
    label: 'Yellowing of the bone',
    min: 0,
    max: 1,
    value: 0.45,
});
const polish = knob('polish', {
    label: 'Roughness',
    min: 0.05,
    max: 0.45,
    value: 0.2,
});

// A tile lies flat with its long side along z: two squares end to end.
const half = 0.5;               // half the width of a tile
const top = 0.15;               // half its thickness
const seam = -0.03;             // where the bone is glued to the ebony

// Where the spots sit on one square, in thirds of the way to its edge.
const spots = {
    0: [],
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
    5: [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]],
    6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
};

// The spots are shallow drilled hollows, and a sawn line divides the squares.
const drill = lib.ball({radius: 0.085});
const blank = lib.box({halfSize: [half - 0.03, top - 0.03, 2*half - 0.03]}).round(0.03);
const line = lib.box({halfSize: [half, 0.02, 0.012]}).translate([0, top, 0]);
const pin = lib.ball({radius: 0.055}).scale([1, 0.55, 1]).translate([0, top - 0.005, 0]);
function tile(first, second){
    const hollows = [[first, -half], [second, half]].flatMap(([count, z]) =>
        spots[count].map(([u, v]) => drill.translate([0.27*u, top + 0.04, z + 0.27*v])));
    return hollows.reduce((shape, hollow) => shape.subtract(hollow), blank.subtract(line)).union(pin);
}

// Bone above the seam and ebony below. Anything cut below the face of
// the bone is filled with black, and the middle of the face is the pin.
const bone = gloss({
    diffuse: glsl`mix(vec3(0.92, 0.88, 0.78), vec3(0.82, 0.64, 0.36), ${age}*(0.6 + 0.8*fbm(3.*q)))
        *(0.96 + 0.04*sin(170.*q.x + 4.*fbm(6.*q)))`,
    gloss: 0.06,
    roughness: polish,
});
const ebony = walnut({scale: 0.5, figure: 0.3, pigment: [0.07, 0.06, 0.065], gloss: 0.07, roughness: polish});
const ink = gloss({diffuse: [0.012, 0.011, 0.01], gloss: 0.04, roughness: 0.3});
const brass = metal({specular: metals.brass, roughness: 0.18});
const onFace = glsl`max(abs(q.x) - ${half - 0.04}, abs(q.z) - ${2*half - 0.04}) < 0.`;
const finish = bone
    .where(glsl`q.y < ${top - 0.004} && ${onFace}`, ink)
    .where(glsl`q.y < ${seam}`, ebony)
    .where(glsl`q.y > 0. && length(q.xz) < 0.056`, brass);

let count = 0;
const domino = (first, second) => solid('tile' + count++, {shape: tile(first, second), material: finish});

// The line of play runs along x. A double lies across it, and the next
// tile starts where the last one ended.
const played = [[6, 4], [4, 4], [4, 1], [1, 3], [3, 3]];
const gap = 0.02;
let x = -4.1;
const row = played.map(([first, second]) => {
    const double = first === second;
    const length = double ? half : 2*half;
    x += length + gap;
    const placed = domino(first, second)
        .rotateY(double ? 0 : 90)
        .translate([x, top + 0.001, -0.6]);
    x += length;
    return placed;
});

// A hand of three stands on edge at the front, faces to the player.
const hand = [[5, 2], [6, 6], [2, 0]].map(([first, second], i) => domino(first, second)
    .rotateZ(-90)
    .rotateY(-90 + 12*(i - 1))
    .translate([-2.3 + 2.15*i, half + 0.001, 1.9 + 0.25*Math.abs(i - 1)]));

// Two more wait face down.
const boneyard = [[3.6, -2.7, 25], [4.1, 1.3, -40]].map(([px, pz, turn]) => domino(1, 5)
    .rotateZ(180)
    .rotateY(turn)
    .translate([px, top + 0.001, pz]));

export default scene({
    objects: [...row, ...hand, ...boneyard],
    environment: windowRoom({
        table: walnut({scale: 1.5, figure: 0.5, textured: true, pigment: [0.62, 0.58, 0.56], roughness: 0.36}),
        power: 7,
        fill: 2.6,
        windowZ: -1.6,
    }),
    march: {epsilon: 0.0001},
});
