import {
    scene, solid, group, profile, lib, shapes, glsl, material, knob,
} from '../../../js/scenegen/index.js';
import {
    glass, metal, metals, agate, lapis, maple, walnut, windowRoom,
} from '../../../js/presets/index.js';
import source from './swirl.glsl?raw';

const {swirl} = shapes(source);

const polish = knob('polish', {
    label: 'Board roughness',
    min: 0.1,
    max: 0.5,
    value: 0.28,
});

const spacing = 1.3;                // from one hole to the next
const top = 0.7;                    // height of the board's face
const hollow = 0.56;                // radius of the ball that cuts each hole
const sink = 0.13;                  // how deep the holes and the channel go
const channelRadius = 5.15;

// Clip the 7 × 7 grid to a cross to leave 33 holes.
const arm = [1.5*spacing, 1, 3.5*spacing];
const cross = lib.box({halfSize: arm}).union(lib.box({halfSize: [arm[2], 1, arm[0]]}));
const holes = lib.ball({radius: hollow})
    .repeat({spacing, limit: [3, 0, 3]})
    .intersect(cross);
const channel = lib.torus({ringRadius: channelRadius, tubeRadius: hollow}).rotateX(90);
const board = lib.cylinder({radius: 6.05, halfHeight: top/2, rounding: 0.16})
    .translate([0, top/2, 0])
    .subtract(holes.union(channel).translate([0, top + hollow - sink, 0]), {blend: 0.03});

// A marble of radius 0.5 rests on the bottom of a hole or of the channel.
const rest = top - sink + 0.5;
const inHole = ([column, row]) => [column*spacing, rest, row*spacing];
const inChannel = degrees => {
    const angle = degrees*Math.PI/180;
    return [channelRadius*Math.sin(angle), rest, channelRadius*Math.cos(angle)];
};

// Matching the refractive indices prevents reflections at the colored inserts.
const ior = 1.52;
const clear = glass({ior, tint: [0.86, 0.96, 0.92], depth: 1});
const ball = lib.ball({radius: 0.5});
const inside = (name, shape, color) => solid(name, {
    nestedIn: 'ball',
    shape,
    material: material({diffuse: color, ior}),
});
const glassBall = parts => [...parts, solid('ball', {
    shape: ball,
    material: clear,
})];

const white = [0.9, 0.88, 0.82];

// Three blades twist through a third of a turn to make a cat's eye.
const blade = profile.segment({a: [0, 0], b: [0.3, 0]}).round(0.014);
const vane = blade
    .union(blade.rotate(120))
    .union(blade.rotate(240))
    .twist({halfDepth: 0.4, angle: 120})
    .intersect(lib.ellipsoid({radii: [0.24, 0.24, 0.38]}), {blend: 0.03});
const catsEye = color => glassBall([inside('eye', vane, color)]);

// Two pairs of colored bands wrap around the white threads.
const cage = swirl({strands: 9, radius: 0.17, size: [0.012, 0.012], turns: 1.2});
const bands = swirl({strands: 2, radius: 0.41, size: [0.008, 0.11], turns: 0.7});
const latticinio = (first, second) => glassBall([
    inside('cage', cage, white),
    inside('first', bands, first),
    inside('second', bands.rotateZ(90), second),
]);

// Two ribbons cross on the axis inside a ring of threads.
const ribbon = swirl({strands: 2, radius: 0.13, size: [0.13, 0.014], turns: 0.9});
const threads = swirl({strands: 6, radius: 0.42, size: [0.01, 0.01], turns: 0.9});
const dividedCore = (first, second, third) => glassBall([
    inside('first', ribbon, first),
    inside('second', ribbon.rotateZ(90), second),
    inside('threads', threads, third),
]);

// Stretch the flecks along the polar axis of the marble.
const flecks = glsl`
    vec3 onionskin(vec3 q, vec3 first, vec3 second){
        vec3 drawn = vec3(13.*q.xy, 3.*q.z);
        vec3 color = vec3(${white});
        color = mix(color, first, smoothstep(0.5, 0.57, fbm(drawn)));
        return mix(color, second, smoothstep(0.56, 0.62, fbm(drawn + 7.3)));
    }
`;
const onionskin = (first, second) => glassBall([
    inside('skin', lib.ball({radius: 0.44}), glsl`onionskin(q, vec3(${first}), vec3(${second}))`),
]);

// A clearie is tinted glass all through, with a few bubbles of air.
const bubbles = lib.ball({radius: 0.05}).translate([0.12, 0.2, 0.1])
    .union(lib.ball({radius: 0.028}).translate([-0.2, 0.05, 0.18]))
    .union(lib.ball({radius: 0.035}).translate([0.05, -0.22, -0.15]))
    .union(lib.ball({radius: 0.02}).translate([-0.1, 0.25, -0.2]));
const clearie = tint => [solid('ball', {
    shape: ball.subtract(bubbles),
    material: glass({ior, tint, depth: 0.7}),
})];

const plain = finish => [solid('ball', {
    shape: ball,
    material: finish,
})];
const carnelian = agate({bands: 9, scale: 0.42, roughness: 0.06});
const blueStone = lapis({scale: 0.5});
const steel = metal({specular: metals.chrome, roughness: 0.04});

const place = (name, parts, at, [axis, angle]) => group(name, parts)
    .rotate(axis, angle)
    .translate(at);

const red = [0.7, 0.025, 0.02];
const blue = [0.02, 0.12, 0.62];
const yellow = [0.95, 0.62, 0.02];
const green = [0.03, 0.42, 0.12];
const orange = [0.9, 0.24, 0.02];

const inPlay = [
    place('swirl', latticinio(red, blue), inHole([0, 1]), [[1, 0.3, 0.2], 70]),
    place('yellowEye', catsEye(yellow), inHole([1, 2]), [[0.2, 1, 0.5], 140]),
    place('onion', onionskin(red, blue), inHole([-1, 2]), [[0.4, 0.2, 1], 35]),
    place('cobalt', clearie([0.22, 0.42, 0.95]), inHole([2, 0]), [[1, 1, 0], 100]),
    place('core', dividedCore(orange, green, yellow), inHole([-2, 1]), [[0, 1, 1], 60]),
    place('agate', plain(carnelian), inHole([1, 0]), [[1, 0, 0.6], 55]),
    place('greenEye', catsEye(green), inHole([-1, -1]), [[1, 0.4, 0], 80]),
    place('steelie', plain(steel), inHole([0, -2]), [[0, 1, 0], 0]),
];

// Add 0.15° to the contact angle to leave a hairline gap between marbles.
const step = 2*Math.asin(0.5/channelRadius)*180/Math.PI + 0.15;
const jumped = [
    place('lapis', plain(blueStone), inChannel(-step), [[1, 0.2, 0.4], 40]),
    place('blueEye', catsEye(blue), inChannel(0), [[0.3, 1, 0.2], 110]),
    place('swirl2', latticinio(green, yellow), inChannel(step), [[1, 0.1, 0.5], 85]),
    place('onion2', onionskin(green, orange), inChannel(2*step), [[0.2, 0.3, 1], 50]),
    place('amber', clearie([0.95, 0.5, 0.08]), inChannel(3*step), [[1, 1, 0.3], 20]),
];

export default scene({
    objects: [
        ...inPlay,
        ...jumped,
        solid('board', {
            at: [0, 0.001, 0],
            shape: board,
            material: maple({
                textured: true,
                bump: 0.0006,
                scale: 0.9,
                figure: 0.3,
                pigment: [1.0, 0.8, 0.5],
                roughness: polish,
            }),
        }),
    ],
    environment: windowRoom({
        table: walnut({scale: 1.6, pigment: [0.5, 0.46, 0.45], roughness: 0.42}),
        size: 1.6,
        power: 7,
        fill: 2.4,
        windowZ: -2.2,
    }),
    glsl: [flecks],
    march: {epsilon: 0.0001},
});
