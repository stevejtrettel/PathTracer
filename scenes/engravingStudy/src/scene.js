import {scene, solid, lib, trace, knob, field, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, matte, sphereLight} from '../../../js/presets/index.js';

// Grooves cut along a plane, a cylinder and a family of circles, on a coin and on a ball.

const width = knob('lineWidth', {
    label: 'Groove width',
    min: 0.006,
    max: 0.048,
    step: 0.001,
    value: 0.021,
});
const depth = knob('cutDepth', {
    label: 'Groove depth',
    min: 0,
    max: 0.035,
    step: 0.001,
    value: 0.015,
});
const count = knob('petals', {
    label: 'Circles',
    type: 'int',
    min: 3,
    max: 16,
    step: 1,
    value: 9,
});
const offset = knob('circleOffset', {
    label: 'Circle offset',
    min: 0.06,
    max: 0.31,
    value: 0.224,
});
const line = {width, depth};

const plane = lib.halfSpace({normal: [1, 0, 0]}).rotate([0, 0, 1], 30);
const cylinder = lib.cylinder({radius: 0.38, halfHeight: 1, rounding: 0}).rotate([1, 0, 0], 90);

// The minimum distance to any circle. Taking the minimum preserves
// the unit gradient bound, including where two grooves cross.
const flower = field(glsl`
    float rosette(vec3 q){
        float d = 10.0;
        for(int i = 0; i < ${count}; ++i){
            float a = 6.28318531*float(i)/float(${count});
            vec2 c = ${offset}*vec2(cos(a), sin(a));
            d = min(d, abs(length(q.xy - c) - 0.295));
        }
        return d;
    }
`, {gradBound: 1});

const bronze = metal({specular: metals.bronze, roughness: 0.29});
const enamel = gloss({diffuse: [0.49, 0.082, 0.036], roughness: 0.17});
const jade = gloss({diffuse: [0.008, 0.108, 0.089], roughness: 0.18});
const gold = metal({specular: metals.gold, roughness: 0.22});
const gilded = jade.where(glsl`${flower}(q) < 0.5*${width} && ${depth} > 0.0`, gold);

function samples(s) {
    return [
        {
            shape: s.engrave(plane, line).engrave(plane.rotate([0, 0, 1], 90), line),
            material: bronze,
        },
        {
            shape: s.engrave(cylinder.translate([0.16, 0.08, 0]), line)
                .engrave(cylinder.translate([-0.16, -0.08, 0]), line),
            material: enamel,
        },
        {
            shape: s.engrave(flower, line),
            material: gilded,
        },
    ];
}

const coin = lib.cylinder({radius: 0.63, halfHeight: 0.13, rounding: 0.065}).rotate([1, 0, 0], 90);
const orb = lib.ball({radius: 0.6});

export default scene({
    objects: [coin, orb].flatMap((s, j) => samples(s).map((sample, i) =>
        solid('sample' + j + '_' + i, {
            ...sample,
            at: [(i - 1)*1.54, j ? -0.80 : 0.79, j ? 0.601 : 0.131],
        }))),
    lights: [
        sphereLight({name: 'key', at: [-4, -2, 4.5], radius: 1.65, power: 7, color: [1, 0.91, 0.78]}),
        sphereLight({name: 'rim', at: [4, 3, 3], radius: 1.5, power: 5, color: [0.74, 0.85, 1]}),
    ],
    environment: trace.halfSpace('paper', {
        normal: [0, 0, 1],
        material: matte({diffuse: [0.105, 0.098, 0.093]}),
    }),
    sky: {type: 'gradient', top: [0.55, 0.62, 0.72], bottom: [0.21, 0.18, 0.16]},
    march: {epsilon: 0.000045},
});
