// The five Platonic solids in the Poincaré ball. Each figure has its
// own unit ball. Only the thicknesses are shared, in hyperbolic units.
import {scene, solid, choose, glsl, knob} from '../../../js/scenegen/index.js';
import {hyperbolicPolyhedron, sphereLight, gloss, metal} from '../../../js/presets/index.js';

const edges = knob('wire', {label: 'Tube radius', min: 0.025, max: 0.12, step: 0.005, value: 0.067});
const jade = gloss({diffuse: [0.025, 0.26, 0.30], gloss: 0.12, roughness: 0.14});
const gold = metal({specular: [0.94, 0.61, 0.23], roughness: 0.23, gloss: 0.76});
const pearl = gloss({diffuse: [0.85, 0.75, 0.55], gloss: 0.16, roughness: 0.12});
const material = choose(
    [glsl`partData == POLY_VERTEX`, pearl],
    [glsl`partData == POLY_EDGE`, gold],
    jade,
);

function figure(name, x, y, inradius, faces){
    const shape = hyperbolicPolyhedron(name, {inradius, faces, edges, vertices: 0.145});
    return solid(name, {shape, material, at: [x, y, 0], rotate: {axis: [1, 2, 0], angle: 33}});
}

// Dual figures have the same inradius at the same circumradius.
export default scene({
    objects: [
        figure('tetrahedron',  -1.90,  0.90, 0.3406, true),
        figure('cube',          0.00,  0.90, 0.6447, false),
        figure('octahedron',    1.90,  0.90, 0.6447, true),
        figure('dodecahedron', -0.98, -0.90, 1.0503, false),
        figure('icosahedron',   0.98, -0.90, 1.0503, true),
    ],
    sky: {type: 'gradient', top: [0.162, 0.201, 0.26], bottom: [0.046, 0.054, 0.076]},
    lights: [
        sphereLight({name: 'key', at: [-3.4, 6, 4.8], radius: 3.8, power: 4.6, color: [1, 0.93, 0.80]}),
        sphereLight({name: 'rim', at: [3.3, 6.2, -4.7], radius: 3.2, power: 7.7, color: [0.68, 0.83, 1]}),
        sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.4, power: 1.35, color: [0.72, 0.89, 1]}),
        sphereLight({name: 'side', at: [-7, 0.15, -1.8], radius: 1.4, power: 4, color: [1, 0.82, 0.54]}),
    ],
    march: {epsilon: 0.00008},
});
