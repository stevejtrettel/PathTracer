import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {metal} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

const width = knob('width', {
    label: 'Half width',
    min: 0.05,
    max: 0.17,
    value: 0.155,
});
const ribbon = lib.ribbonKnot({
    ringRadius: 0.66,
    orbitRadius: 0.31,
    turns: 2,
    twists: 3,
    halfWidth: width,
    thickness: 0.009,
    halfTwists: 1,
});

const copper = metal({
    specular: [0.88, 0.35, 0.19],
    roughness: glsl`0.36 + 0.065*sin(1900.0*hem(q))`,
    gloss: 0.88,
});
const edge = metal({specular: [0.96, 0.72, 0.4], roughness: 0.14, gloss: 0.94});

export default scene({
    glsl: [glsl`
        // Follow the rolled edges in the moving cross section of the strip.
        float hem(vec3 p){
            KnotSection cut = torusKnot_section(p, 0.66, 0.31, 2, 3, ${width});
            vec2 uv = rot2(0.5*cut.angle)*cut.offset;
            return abs(uv.x);
        }
    `],
    objects: [
        solid('ribbon', {
            shape: ribbon,
            material: copper.where(glsl`hem(q) > ${width} - 0.003`, edge),
        }).rotateY(-29).rotateX(62).rotateZ(-14),
    ],
    environment: glassStudio({glow: [0.06, 0.15, 0.21], center: [2, -3]}),
    march: {epsilon: 0.000035, normalEpsilon: 0.00007, maxSteps: 850},
});
