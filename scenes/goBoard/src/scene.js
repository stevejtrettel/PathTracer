import {scene, solid, group, profile, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, maple, walnut, windowRoom} from '../../../js/presets/index.js';

// A corner opening on a kaya board. Black's bowl stands beside it with
// its lid turned over to hold two captured stones.

const polish = knob('polish', {
    label: 'Board roughness',
    min: 0.1,
    max: 0.5,
    value: 0.27,
});
const pores = knob('grainDepth', {
    label: 'Open grain',
    min: 0,
    max: 0.002,
    step: 0.0001,
    value: 0.0006,
});

const spacing = 0.5;        // between lines
const top = 0.36;           // thickness of the board
const stoneRadius = 0.236;
const stoneHeight = 0.088;  // half the thickness of a stone


// --- board ---

// The 19 lines each way, and the nine star points six lines apart.
const ruling = glsl`
    bool onGrid(vec2 p, float spacing){
        vec2 toLine = abs(fract(p/spacing + 0.5) - 0.5)*spacing;
        vec2 beyond = abs(p) - 9.*spacing;
        bool line = min(toLine.x, toLine.y) < 0.007;
        bool star = length(p - 6.*spacing*round(p/(6.*spacing))) < 0.034;
        return (line || star) && max(beyond.x, beyond.y) < 0.007;
    }
`;

// Kaya is a pale yellow softwood with a fine straight grain.
const kaya = maple({
    textured: true,
    bump: pores,
    scale: 0.75,
    figure: 0.22,
    ringsPerUnit: 20,
    pigment: [1.0, 0.8, 0.42],
    gloss: 0.055,
    roughness: polish,
});
const lacquer = gloss({diffuse: [0.02, 0.018, 0.016], gloss: 0.05, roughness: 0.25});
const edge = 9.75*spacing;
const board = solid('board', {
    at: [0, top/2, 0],
    shape: lib.box({halfSize: [edge - 0.03, top/2 - 0.03, edge - 0.03]}).round(0.03),
    material: kaya.where(glsl`q.y > ${top/2 - 0.001} && onGrid(q.xz, ${spacing})`, lacquer),
});


// --- stones ---

// A stone is a flattened ball. Columns and rows count from the near left
// corner, and each stone sits a little off its point, as if set by hand.
const stone = lib.ellipsoid({radii: [stoneRadius, stoneHeight, stoneRadius]});
const join = shapes => shapes.reduce((a, b) => a.union(b));
const played = points => join(points.map(([column, row], i) => stone.translate([
    (column - 10)*spacing + 0.012*Math.sin(7*i),
    top + stoneHeight,
    (10 - row)*spacing + 0.012*Math.cos(5*i),
])));

// A 3-3 invasion under the corner star point, and a few stones farther off.
const black = played([
    [4, 4], [4, 3], [3, 5], [3, 6], [3, 7], [5, 2], [5, 3],
    [10, 3], [16, 4], [3, 12], [4, 16],
]);
const white = played([
    [3, 3], [3, 4], [2, 5], [2, 6], [2, 7], [4, 2], [3, 2],
    [7, 3], [14, 3], [6, 10], [3, 15],
]);

const slate = gloss({
    diffuse: glsl`vec3(0.02, 0.021, 0.024)*(0.8 + 0.4*fbm(30.*q))`,
    gloss: 0.035,
    roughness: 0.38,
});
// Fine growth lines cross each shell stone.
const shell = gloss({
    diffuse: glsl`vec3(0.87, 0.85, 0.79)*(0.97 + 0.03*sin(260.*q.x + 3.*sin(9.*q.z)))`,
    gloss: 0.07,
    roughness: 0.16,
});


// --- bowl and lid ---

// Each drawing is [radius, height]. The bowl is a ball with the top and
// bottom cut flat, hollowed by a smaller ball that leaves a thick floor.
const slice = (low, high) => profile.box({halfSize: [2, (high - low)/2]}).translate([0, (low + high)/2]);
const round = (radius, y) => profile.circle({radius}).translate([0, y]);
const mouth = 1.0;
const bowl = round(0.9, 0.62).intersect(slice(0.03, mouth))
    .subtract(round(0.815, 0.66).intersect(slice(0.13, 2)), {blend: 0.03})
    .revolve();

// The stones in the bowl: a full layer below, and a ring of loose ones
// lying on it, each tipped toward the middle.
const level = 0.66;
const heap = round(0.813, 0.66).intersect(slice(0.13, level)).revolve();
const loose = join([0, 1, 2, 3, 4, 5].map(k => stone
    .rotateZ(14)
    .translate([0.46, level + 0.07, 0])
    .rotateY(60*k + 20))
    .concat(stone.rotateX(-9).translate([0.03, level + 0.13, 0.02])));

// The lid is a shallow dish when turned over: a thick arc, like a saucer.
const dish = profile.arc({radius: 1.5, halfAngle: 33})
    .rotate(-90)
    .translate([0, 1.5 + 0.045])
    .round(0.045)
    .revolve();
// A stone at distance d from the middle of the dish rests at this height.
const inDish = d => 1.5 + 0.045 - Math.sqrt((1.5 - 0.045 - stoneHeight)**2 - d*d);
const captured = stone.translate([-0.2, inDish(0.2), 0.05])
    .union(stone.rotateZ(-9).translate([0.33, inDish(0.33) + 0.02, -0.12]));

const chestnut = walnut({
    textured: true,
    bump: pores,
    scale: 0.9,
    figure: 0.9,
    pigment: [0.9, 0.72, 0.6],
    gloss: 0.08,
    roughness: 0.22,
});
const bowlAt = [-6.4, 0, 0.6];
const lidAt = [-6.1, 0, 3.0];


const game = group('game', [
    board,
    solid('black', {shape: black, material: slate}),
    solid('white', {shape: white, material: shell}),
    solid('bowl', {at: bowlAt, shape: bowl, material: chestnut}),
    solid('spare', {at: bowlAt, shape: heap.union(loose), material: slate}),
    solid('lid', {at: lidAt, shape: dish, material: chestnut}),
    solid('captured', {at: lidAt, shape: captured, material: shell}),
]);

export default scene({
    // Bring the near left corner to the middle of the table.
    objects: [game.rotateY(-14).translate([2.9, 0.001, -2.4])],
    environment: windowRoom({
        table: walnut({scale: 1.6, pigment: [0.5, 0.46, 0.45], roughness: 0.42}),
        power: 7,
        fill: 2.6,
        windowZ: -2,
    }),
    glsl: [ruling],
    march: {epsilon: 0.0001},
});
