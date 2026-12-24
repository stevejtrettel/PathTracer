import {scene, solid, profile, lib, glsl} from '../../../js/scenegen/index.js';
import {
    celadon, stoneware, gloss, walnut, slate, windowRoom,
} from '../../../js/presets/index.js';

const wall = profile.arc({radius: 1.2, halfAngle: 69})
    .rotate(-90)
    .translate([0, 1.32])
    .round(0.045);
const foot = profile.circle({radius: 0.09}).translate([0.43, 0.09]);
const bowl = wall.union(foot, {blend: 0.04}).revolve();

// The far side of each rounded foot touches the bowl below it first.
const inner = 1.2 - 0.045;

function rise(shift){
    const reach = 0.43 + Math.abs(shift);
    return 1.32 - Math.sqrt((inner - 0.09)**2 - reach**2) - 0.09;
}

const jade = celadon({pigment: [1.1, 1.18, 1], cells: 7, crackle: 0.6, roughness: 0.14});
const deep = celadon({pigment: [0.27, 0.54, 0.66], cells: 5, crackle: 0.4});
const blue = celadon({pigment: [0.52, 0.85, 1.28], cells: 8, roughness: 0.18});
const cream = stoneware({scale: 0.75, iron: 0.21, gloss: 0.09, roughness: 0.19});
const clay = stoneware({pigment: [0.68, 0.5, 0.34]});
const iron = gloss({diffuse: [0.12, 0.047, 0.016], roughness: 0.23});

function dish(name, glaze, at, turn){
    return solid(name, {
        at,
        rotate: {axis: [0, 1, 0], angle: turn},
        shape: bowl,
        material: glaze
            .where(glsl`q.y < 0.085`, clay)
            .where(glsl`q.y > 0.917 + 0.009*valueNoise(18.*q)`, iron),
    });
}

// Small shifts keep the flared walls clear of the rim below.
const stack = [
    ['bottom', deep, 0.76],
    ['middle', cream, 0.727],
    ['blue', blue, 0.762],
    ['top', jade, 0.74],
];
let height = 0;
const dishes = stack.map(([name, glaze, x], i) => {
    if(i) height += rise(x - stack[i - 1][2]);
    return dish(name, glaze, [x, height, -0.25], 73*i);
});

// The grain follows the shaft. Tilt it by the taper so both ends rest on the rim.
const wood = walnut({point: glsl`q.yxz`, scale: 0.45, figure: 0.1});
const taper = Math.atan((0.053 - 0.027)/3.24)*180/Math.PI;

function chopstick(name, z){
    return solid(name, {
        shape: lib.cone({halfHeight: 1.62, radiusLow: 0.027, radiusHigh: 0.053}),
        material: wood.where(glsl`q.y > 1.15`, iron),
    })
        .rotateZ(-90 + taper)
        .rotateY(32)
        .translate([0.74, 0.975 + height, z]);
}

export default scene({
    objects: [
        ...dishes,
        dish('single', jade, [-1.36, 0, 0.83], 0),
        chopstick('near', -0.11),
        chopstick('far', -0.39),
    ],
    environment: windowRoom({
        table: slate({scale: 0.65}),
        power: 10,
        fill: 1.5,
        windowZ: -2.8,
    }),
});
