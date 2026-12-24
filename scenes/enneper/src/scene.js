import {scene, surface, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, grid, metal, metals, portraitStudio} from '../../../js/presets/index.js';

const radius = knob('radius', {
    label: 'Cut radius',
    min: 1,
    max: 5,
    value: 1.94,
});
const style = knob('gridStyle', {
    label: 'Grid',
    type: 'int',
    min: 0,
    max: 2,
    value: 1,
    choices: ['Off', 'Red and ivory', 'Gold'],
});
const spacing = knob('spacing', {
    label: 'Grid spacing',
    min: 0.08,
    max: 0.5,
    step: 0.01,
    value: 0.16,
});
const width = knob('width', {
    label: 'Line width',
    min: 0.005,
    max: 0.08,
    step: 0.001,
    value: 0.022,
});

// Fit a variable piece of the surface inside a fixed spherical crop.
const crop = 1.94;
const size = glsl`${crop} / ${radius}`;
const enneper = lib.enneper({size});
const red = gloss({diffuse: [0.64, 0.021, 0.009], gloss: 0.14, roughness: 0.18});
const ivory = gloss({diffuse: [0.88, 0.78, 0.65], gloss: 0.1, roughness: 0.2});
const gold = metal({specular: metals.gold, roughness: 0.24});

// t = u² + v² and z = u² − v² are unchanged by the rotation about z.
// The grid is symmetric, so only the absolute values of u and v matter.
const p = glsl`(q / (${size}))`;
const t = glsl`enneperParameterRadius2(${p})`;
const uv = glsl`sqrt(max(0.5 * (${t} + vec2(${p}.z, -${p}.z)), vec2(0.0)))`;
const lines = grid(glsl`${uv} / ${spacing}`, {width});
const swap = glsl`reverseData != (${style} == 1 && ${lines})`;
const gild = glsl`${style} == 2 && ${lines}`;

export default scene({
    objects: [
        surface('enneper', {
            shape: enneper.rotateZ(20),
            clip: lib.ball({radius: crop}),
            rotate: {axis: [1, 0.18, 0], angle: -45},
            front: red.where(swap, ivory).where(gild, gold),
            back: ivory.where(swap, red).where(gild, gold),
        }),
    ],
    environment: portraitStudio({size: 2, color: [0.048, 0.025, 0.023]}),
    march: {epsilon: 0.00003, maxSteps: 900},
});
