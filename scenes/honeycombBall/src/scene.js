import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';
import source from './ballNet.glsl?raw';

const {ballNet} = shapes(source);
const family = knob('family', {
    label: 'Honeycomb',
    type: 'int',
    min: 1,
    max: 4,
    value: 2,
    choices: [
        'Hexagons {6,3,3}',
        'Dodecahedra {5,3,4}',
        'Dodecahedra {5,3,5}',
        'Cubes {4,3,5}',
    ],
});
const automatic = knob('automatic', {
    label: 'Use preset radius',
    type: 'bool',
    value: true,
});
const radius = knob('cut', {
    label: 'Vertex cutoff',
    min: 0.74,
    max: 0.955,
    step: 0.001,
    value: 0.937,
});
const edges = knob('edges', {
    label: 'Edge radius',
    min: 0.012,
    max: 0.052,
    step: 0.001,
    value: 0.024,
});
const vertices = knob('vertices', {
    label: 'Vertex radius',
    min: 0.115,
    max: 0.22,
    step: 0.001,
    value: 0.116,
});

// In {p, q, r}, each cell is a {p, q} polyhedron and r cells meet along an edge.
const symbol = glsl`
    ${family} == 1 ? vec3(6, 3, 3) :
    ${family} == 2 ? vec3(5, 3, 4) :
    ${family} == 3 ? vec3(5, 3, 5) : vec3(4, 3, 5)`;
const presetRadius = glsl`
    ${family} == 1 ? 0.891 :
    ${family} == 2 ? 0.937 :
    ${family} == 3 ? 0.943 : 0.893`;
const cut = glsl`${automatic} ? (${presetRadius}) : ${radius}`;

// Darken the far side so the front pentagon stays distinct at crossings.
const depth = glsl`smoothstep(-0.55, 0.45, q.z)`;
const coral = gloss({
    diffuse: glsl`mix(vec3(0.19, 0.018, 0.012), vec3(0.92, 0.115, 0.031), ${depth})`,
    gloss: 0.06, roughness: 0.29,
});
const ivory = gloss({
    diffuse: glsl`mix(vec3(0.26, 0.22, 0.17), vec3(0.96, 0.86, 0.70), ${depth})`,
    gloss: 0.11, roughness: 0.22,
});

export default scene({
    objects: [
        solid('cells', {
            shape: ballNet({symbol, cut, edges, vertices}),
            material: coral.where(glsl`partData == 1`, ivory),
        }),
    ],
    lights: [
        sphereLight({
            name: 'key',
            at: [-4, 4, 4],
            radius: 2.1,
            power: 7,
            color: [1, 0.92, 0.82],
        }),
        sphereLight({
            name: 'rim',
            at: [4, 3, -3],
            radius: 1.5,
            power: 8,
            color: [0.82, 0.89, 1],
        }),
        sphereLight({name: 'fill', at: [3.5, -3, 2], radius: 1.4, power: 2}),
    ],
    sky: {type: 'gradient', top: [0.12, 0.17, 0.23], bottom: [0.018, 0.025, 0.046]},
    march: {epsilon: 0.000014, maxSteps: 640},
});
