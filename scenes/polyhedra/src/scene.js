// Three choices of parts. Each figure is one solid, even at the joins.
import {scene, solid, choose, glsl, knob} from '../../../js/scenegen/index.js';
import {polyhedron, wythoff, sphereLight, gloss, metal} from '../../../js/presets/index.js';

const wire = knob('wire', {label: 'Edge radius', min: 0.008, max: 0.05, step: 0.001, value: 0.023});
const teal = gloss({diffuse: [0.025, 0.26, 0.30], gloss: 0.12, roughness: 0.14});
const gold = metal({specular: [0.94, 0.61, 0.23], roughness: 0.23, gloss: 0.76});
const pearl = gloss({diffuse: [0.85, 0.75, 0.55], gloss: 0.16, roughness: 0.12});
const enamel = choose(
    [glsl`partData == POLY_VERTEX`, pearl],
    [glsl`partData == POLY_EDGE`, gold],
    teal,
);

const solidBody = polyhedron('truncatedTetrahedron');
const decorated = polyhedron('rhombicuboctahedron', {edges: wire, vertices: 0.055});

// The same as polyhedron('truncatedIcosahedron', ...), from its mirrors.
const cage = wythoff({group: 5, weights: [0, 1, 1], faces: false, edges: wire, vertices: 0.045});

export default scene({
    objects: [
        solid('body', {shape: solidBody, at: [-2.28, 0, 0], material: teal,
            rotate: {axis: [1, 2, 0], angle: 32}}),
        solid('ornament', {shape: decorated, material: enamel,
            rotate: {axis: [1, 2, 0], angle: 23}}),
        solid('cage', {shape: cage, at: [2.28, 0, 0], material: enamel,
            rotate: {axis: [1, 2, 0], angle: 42}}),
    ],
    sky: {type: 'gradient', top: [0.162, 0.201, 0.26], bottom: [0.046, 0.054, 0.076]},
    lights: [
        sphereLight({name: 'key', at: [-3.4, 6, 4.8], radius: 3.8, power: 4.6, color: [1, 0.93, 0.80]}),
        sphereLight({name: 'rim', at: [3.3, 5.6, -4.7], radius: 3.2, power: 7.7, color: [0.68, 0.83, 1]}),
        sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.4, power: 1.35, color: [0.72, 0.89, 1]}),
        sphereLight({name: 'side', at: [-7, 0.15, -1.8], radius: 1.4, power: 4, color: [1, 0.82, 0.54]}),
    ],
    march: {epsilon: 0.00008},
});
