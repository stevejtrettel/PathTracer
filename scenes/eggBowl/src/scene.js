import {scene, solid, profile, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, stoneware, oak, windowRoom} from '../../../js/presets/index.js';

// Brown, cream and blue eggs in a stoneware bowl.

// Blending a small circle into a large one gives the outline of an egg,
// blunt at one end. It is drawn upright and then laid on its side.
const egg = profile.circle({radius: 0.4})
    .union(profile.circle({radius: 0.26}).translate([0, 0.36]), {blend: 0.34})
    .revolve()
    .translate([0, -0.1, 0])
    .rotateZ(90);

// The inside of the bowl is part of a sphere, so an egg lying at
// distance d from the middle rests at this height.
const inner = 3.6;
const lift = 0.16;
const rest = d => inner + lift - Math.sqrt((inner - 0.41)**2 - d*d);

// Seven eggs fill the bowl: one in the middle and six lying round it.
const places = [{at: [0, rest(0), 0], turn: 25}];
for(let k = 0; k < 6; k++){
    const a = k*Math.PI/3 + 0.2;
    places.push({
        at: [1.18*Math.cos(a), rest(1.18), 1.18*Math.sin(a)],
        turn: 90 - a*180/Math.PI + 14*Math.sin(3*k),
    });
}
// One more rests on top, and two lie on the table.
places.push({at: [0.45, rest(0) + 0.7, 0.42], turn: 115});
places.push({at: [-2.7, 0.401, 1.5], turn: 40});
places.push({at: [2.6, 0.401, 1.3], turn: -65});

const shell = (color, speckle) => gloss({
    diffuse: glsl`vec3(${color})*(1. - ${speckle}*smoothstep(0.62, 0.7, fbm(26.*q)))*(0.94 + 0.12*fbm(70.*q))`,
    gloss: 0.03,
    roughness: 0.42,
});
const brown = shell([0.6, 0.33, 0.18], 0.35);
const cream = shell([0.84, 0.74, 0.6], 0);
const blue = shell([0.52, 0.7, 0.66], 0.15);
const colors = [brown, cream, brown, blue, cream, brown, brown, cream, brown, blue];

const rim = lib.halfSpace({normal: [0, 1, 0]}).translate([0, 1.0, 0]);
const bowl = lib.ball({radius: inner + 0.11})
    .shell({inward: 0.11})
    .translate([0, inner + lift, 0])
    .intersect(rim, {blend: 0.05})
    .union(lib.cylinder({radius: 1.05, halfHeight: 0.07, rounding: 0.03}).translate([0, 0.07, 0]),
        {blend: 0.05});

export default scene({
    objects: [
        ...places.map(({at, turn}, i) => solid('egg' + i, {
            at,
            rotate: {axis: [0, 1, 0], angle: turn},
            shape: egg,
            material: colors[i],
        })),
        solid('bowl', {
            shape: bowl,
            material: stoneware({scale: 0.5, iron: 0.3, pigment: [0.95, 1.0, 1.08], roughness: 0.3}),
        }),
    ],
    environment: windowRoom({
        table: oak({scale: 1.5, rays: 0.15, pigment: [0.72, 0.66, 0.6], roughness: 0.45}),
        power: 7,
        fill: 2.6,
        windowZ: -1.6,
    }),
});
