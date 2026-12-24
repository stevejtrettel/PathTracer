import {scene, solid, lib, glsl, trace} from '../../../js/scenegen/index.js';
import {gloss, matte, quadLight} from '../../../js/presets/index.js';

const resin = diffuse => gloss({diffuse, gloss: 0.065, roughness: 0.075});
const ivory = resin([0.88, 0.81, 0.65]);
const black = resin([0.005, 0.004, 0.006]);
const red = resin([0.57, 0.013, 0.006]);
const yellow = resin([0.91, 0.49, 0.008]);

// Draw the two loops of the eight on the white spot.
const eight = black
    .where(glsl`q.z > 0.58`, ivory)
    .where(glsl`q.z > 0.58 && abs(length(q.xy - vec2(0., 0.089)) - 0.079) < 0.03`, black)
    .where(glsl`q.z > 0.58 && abs(length(q.xy + vec2(0., 0.084)) - 0.092) < 0.03`, black);
const stripe = ivory.where(glsl`abs(q.y) < 0.39`, red);

function ball(name, material, x, z, roll, tilt){
    return solid(name, {
        shape: lib.ball({radius: 0.66}),
        material,
    }).rotateZ(roll).rotateX(tilt).translate([x, 0.66, z]);
}

const cloth = matte({
    diffuse: glsl`vec3(0.009, 0.155, 0.115)*(0.4 + 1.2*fbm(125.*q))`,
});

export default scene({
    objects: [
        ball('eight', eight, -0.39, 0.69, -18, -32),
        ball('stripe', stripe, 0.99, 0.04, 36, 16),
        ball('yellow', yellow, -1.5, -0.64, 0, 0),
        ball('cue', ivory, 0.24, -2.02, 0, 0),
    ],
    lights: [
        quadLight({
            name: 'lamp', at: [-1, 4, -1.6],
            u: [2.3, 0, 0], v: [0, 0, 0.58],
            color: [1, 0.86, 0.65], power: 11,
        }),
        quadLight({
            name: 'softbox', at: [-5, 2.5, 2],
            u: [0.7, 0, 1.75], v: [0, 1.6, 0], power: 4,
        }),
        quadLight({
            name: 'window', at: [5, 2, -3],
            u: [1, 0, 1.6], v: [0, 1.35, 0],
            color: [0.6, 0.78, 1], power: 4,
        }),
    ],
    environment: trace.halfSpace('table', {normal: [0, 1, 0], material: cloth}),
    sky: {type: 'gradient', top: [0.17, 0.14, 0.1], bottom: [0.02, 0.02, 0.02]},
});
