import {scene, solid, profile, lib} from '../../../js/scenegen/index.js';
import {gloss, matte, subsurface, marble, windowRoom} from '../../../js/presets/index.js';

// A bowl of dark cherries by a window, with a few on the marble.

// A cherry is a slightly flattened ball with a dimple for the stem.
const fruit = lib.ball({radius: 0.5})
    .subtract(lib.ball({radius: 0.15}).translate([0, 0.56, 0]), {blend: 0.22})
    .scale([1, 0.9, 0.95]);

// The stem is an arc that leaves the dimple going straight up and leans
// over to one side. It ends in the woody knob that held it to the branch.
const reach = 1.5;
const sweep = 46;
const tip = [
    reach*(Math.cos(sweep*Math.PI/180) - 1),
    reach*Math.sin(sweep*Math.PI/180) + 0.36,
    0,
];
const stalk = profile.circle({radius: 0.022})
    .bend({radius: reach, angle: sweep})
    .rotateX(90)
    .rotateZ(sweep/2)
    .translate([-reach, 0.36, 0])
    .union(lib.ball({radius: 0.05}).translate(tip), {blend: 0.04});

// Lean a cherry over about x, turn it to its heading and set it down.
// A pair hangs from one knob: one cherry each side, the second turned round.
const fruits = [];
const stalks = [];
function cherry(at, lean, heading, side = 0){
    const place = shape => shape
        .rotateY(side < 0 ? 180 : 0)
        .translate([-side*tip[0], 0, 0])
        .rotateX(lean)
        .rotateY(heading)
        .translate(at);
    fruits.push(place(fruit));
    stalks.push(place(stalk));
}

// The inside of the bowl is part of a sphere, so a cherry at distance d
// from the middle rests at this height.
const inner = 3.2;
const lift = 0.16;
const rest = d => inner + lift - Math.sqrt((inner - 0.47)**2 - d*d);

// One cherry in the middle, six around it and three in the hollows on top.
cherry([0, rest(0), 0], 20, 40);
for(let k = 0; k < 6; k++){
    const a = k*Math.PI/3;
    cherry([Math.cos(a), rest(1), Math.sin(a)], 25 + 9*(k % 3), 70*k + 15);
}
for(let k = 0; k < 3; k++){
    const a = (4*k + 1)*Math.PI/6;
    cherry([0.58*Math.cos(a), rest(0) + 0.93, 0.58*Math.sin(a)], 12 + 14*k, 100*k - 30);
}

// On the table: a pair lying on their stems and one single cherry.
const table = [2.5, 0.451, 1.5];
cherry(table, -103, 28, 1);
cherry(table, -103, 28, -1);
cherry([-2.6, 0.451, 1.5], 62, -50);

const rim = lib.halfSpace({normal: [0, 1, 0]}).translate([0, 1.05, 0]);
const bowl = lib.ball({radius: inner + 0.1})
    .shell({inward: 0.1})
    .translate([0, inner + lift, 0])
    .intersect(rim, {blend: 0.04})
    .union(lib.cylinder({radius: 0.95, halfHeight: 0.07, rounding: 0.03}).translate([0, 0.07, 0]),
        {blend: 0.05});

const join = shapes => shapes.reduce((a, b) => a.union(b));

export default scene({
    objects: [
        solid('fruit', {
            shape: join(fruits),
            material: subsurface({
                tint: [0.5, 0.012, 0.03],
                depth: 0.1,
                meanFreePath: 0.06,
                ior: 1.38,
                roughness: 0.03,
            }),
        }),
        solid('stems', {
            shape: join(stalks),
            material: matte({diffuse: [0.3, 0.27, 0.08]}),
        }),
        solid('bowl', {
            shape: bowl,
            material: gloss({diffuse: [0.86, 0.84, 0.78], gloss: 0.08, roughness: 0.1}),
        }),
    ],
    environment: windowRoom({
        table: marble({scale: 2.4, width: 0.02, roughness: 0.2}),
        power: 7.5,
        fill: 2.2,
        windowZ: -1.8,
    }),
    march: {epsilon: 0.0002},
});
