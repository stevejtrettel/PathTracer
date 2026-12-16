import {scene, solid, surface, variety, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {portraitStudio, gloss, metal, metals} from '../../../js/presets/index.js';
import blowup from './blowup.glsl?raw';

const points = knob('points', {label: 'Six points', type: 'bool', value: true});
const pairs = knob('pairs', {label: 'Fifteen lines', type: 'bool', value: true});
const conics = knob('conics', {label: 'Six conics', type: 'bool', value: true});
const turn = knob('turn', {label: 'Turn cubic (°)', min: -180, max: 180, value: 110});

const gold = metal({specular: metals.gold, gloss: 0.68, roughness: 0.21});
const vermilion = gloss({diffuse: [0.82, 0.054, 0.012], roughness: 0.2});
const blue = gloss({diffuse: [0.008, 0.26, 0.36], roughness: 0.2});
const ivory = gloss({diffuse: [0.88, 0.8, 0.63], gloss: 0.065, roughness: 0.25});

// Blowing up a point replaces it with an exceptional line. Every pair
// determines a line and every five determine a conic in the plane.
const uv = glsl`vec2(q.x, -q.z)`;
const drawing = ivory
    .where(glsl`${pairs} && pairDistance2D(${uv}) < 0.009`, blue)
    .where(glsl`${conics} && conicDistance2D(${uv}) < 0.013`, vermilion)
    .where(glsl`${points} && pointDistance2D(${uv}) < 0.061`, gold)
    .where(glsl`length(q.xz) > 1.085 || abs(q.y) < 0.034`, gold);

const inlay = ivory
    .where(glsl`${pairs} && pairDistance3D(q) < 0.021`, blue)
    .where(glsl`${conics} && conicDistance3D(q) < 0.028`, vermilion)
    .where(glsl`${points} && exceptionalDistance3D(q) < 0.032`, gold)
    .where(glsl`length(q) > 2.16`, gloss({diffuse: [0.04, 0.018, 0.01]}));

export default scene({
    glsl: [blowup],
    objects: [
        solid('diagram', {
            shape: lib.cylinder({radius: 1.12, halfHeight: 0.055, rounding: 0.018}),
            material: drawing,
        }).scale(1.41).rotateX(63).rotateY(17).translate([-2.24, -0.753, 0.48]),
        surface('cubic', {
            shape: variety(glsl`return vec4(cubicGrad(p), cubicF(p));`),
            clip: lib.ball({radius: 2.2}),
            front: inlay,
            back: inlay,
        }).rotateX(44).rotateY(turn).translate([1.52, -0.038, -0.42]),
    ],
    environment: portraitStudio({size: 2.4, floor: -2.185, key: 6, color: [0.028, 0.041, 0.054]}),
    march: {epsilon: 0.00008, maxSteps: 580},
});
