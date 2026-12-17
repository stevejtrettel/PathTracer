// Four wheel-thrown bowls. The foot and the curved wall are drawn in
// [radius, height] and fired as a single continuous piece.
import {scene, solid, profile, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {celadon, stoneware, gloss, oak, windowRoom} from '../../../js/presets/index.js';

const radius = 1.34;
const thickness = 0.053;
const center = radius + 0.13;
const angle = 68;
const wall = profile.arc({radius, halfAngle: angle})
    .rotate(-90)
    .translate([0, center])
    .round(thickness);

const edge = 0.021;
const footRadius = 0.49;
const footWidth = 0.068;
const foot = profile.box({halfSize: [footWidth, 0.105], rounding: edge})
    .translate([footRadius, 0.105]);
const bowl = wall.union(foot, {blend: 0.035}).revolve();
const lip = center - radius*Math.cos(angle*Math.PI/180);

// The outer corner of each foot rests against the bowl below it.
// Account for the small sideways shifts from one bowl to the next.
function rise(shift){
    const r = footRadius + footWidth - edge + Math.abs(shift);
    return center - Math.sqrt((radius - thickness - edge)**2 - r*r) - edge + 0.001;
}

const sheen = knob('glaze', {
    label: 'Glaze roughness',
    min: 0.03,
    max: 0.5,
    value: 0.179,
});
const iron = knob('iron', {
    label: 'Iron spots',
    min: 0,
    max: 0.6,
    value: 0.29,
});

const clay = stoneware({scale: 0.68, pigment: [0.56, 0.42, 0.34], iron});
const finishes = [
    celadon({pigment: [0.105, 0.19, 0.26], crackle: 0.38, roughness: sheen}),
    stoneware({offset: [2, 0, 0], pigment: [0.68, 0.41, 0.23], iron, roughness: sheen, gloss: 0.09}),
    celadon({pigment: [0.58, 0.79, 0.85], cells: 7, crackle: 0.46, roughness: sheen}),
    stoneware({scale: 0.82, iron, roughness: sheen, gloss: 0.095}),
];

const offsets = [0, -0.052, 0.017, -0.024];
let height = 0.001;
const stack = finishes.map((finish, i) => {
    if(i) height += rise(offsets[i] - offsets[i - 1]);
    return solid('bowl' + i, {
        at: [offsets[i], height, 0],
        shape: bowl,
        material: finish
            .where(
                glsl`q.y > ${lip + 0.036} + 0.009*(valueNoise(12.*q) - 0.5)`,
                gloss({diffuse: [0.18, 0.067, 0.023], roughness: 0.22}),
            )
            .where(glsl`q.y < 0.163 + 0.008*valueNoise(27.*q)`, clay),
    });
});

export default scene({
    objects: stack,
    ...windowRoom({
        table: oak({scale: 1.21, pigment: [0.58, 0.61, 0.65], roughness: 0.47}),
        power: 5.85,
        fill: 2.35,
        windowZ: -1.25,
    }),
    march: {epsilon: 0.00008},
});
