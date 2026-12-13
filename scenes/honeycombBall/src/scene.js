// Three honeycombs in the Poincaré ball.
import {scene, solid, honeycomb, lib, choose, glsl, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal} from '../../../js/presets/index.js';

const cut = knob('cut', {label: 'Ball radius', min: 0.55, max: 0.93, value: 0.84, step: 0.005});
const dodeca = honeycomb([5, 3, 4], {cut});
const cubes = honeycomb([4, 3, 5], {cut});
const icosa = honeycomb([3, 5, 3], {cut});

// Rotate the model before repeating it. The same ring fits every cell.
const ring = lib.torus({ringRadius: 0.65, tubeRadius: 0.14}).rotate([1, 0, 0], 35);

const pearl = gloss({diffuse: [0.84, 0.72, 0.55], gloss: 0.14, roughness: 0.12});
const jade = gloss({diffuse: [0.025, 0.32, 0.35], gloss: 0.10, roughness: 0.13});
const gold = metal({specular: [0.94, 0.61, 0.23], roughness: 0.22, gloss: 0.78});

export default scene({
    objects: [
        solid('wires', {
            at: [-2, 0, 0], shape: dodeca.skeleton({edges: 0.038, vertices: 0.078}),
            material: choose([glsl`partData == HONEY_VERTEX`, pearl], gold),
        }),
        solid('cells', {
            shape: cubes.repeat(ring, {at: 'cell'}),
            material: jade,
        }),
        solid('beads', {
            at: [2, 0, 0], shape: icosa.skeleton({vertices: 0.22, edges: 0.026}),
            material: choose([glsl`partData == HONEY_VERTEX`, jade], pearl),
        }),
    ],
    sky: {type: 'gradient', top: [0.162, 0.201, 0.26], bottom: [0.046, 0.054, 0.076]},
    lights: [
        sphereLight({name: 'key', at: [-3.4, 6, 4.8], radius: 3.8, power: 4.6, color: [1, 0.93, 0.80]}),
        sphereLight({name: 'rim', at: [3.3, 5.6, -4.7], radius: 3.2, power: 7.7, color: [0.68, 0.83, 1]}),
        sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.4, power: 1.35, color: [0.72, 0.89, 1]}),
        sphereLight({name: 'side', at: [-7, 0.15, -1.8], radius: 1.4, power: 4, color: [1, 0.82, 0.54]}),
    ],
    march: {epsilon: 0.00009, maxSteps: 360},
});
