import {scene, solid, honeycomb, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, sphereLight} from '../../../js/presets/index.js';

const cut = knob('cut', {
    label: 'Ball radius',
    min: 0.72,
    max: 0.997,
    value: 0.987,
});
const edges = knob('edges', {
    label: 'Edge radius',
    min: 0.015,
    max: 0.12,
    value: 0.028,
});
const vertices = knob('vertices', {
    label: 'Vertex radius',
    min: 0.06,
    max: 0.31,
    value: 0.167,
});
const copper = metal({specular: metals.copper, roughness: 0.24});
const enamel = gloss({diffuse: [0.84, 0.78, 0.67], gloss: 0.13, roughness: 0.115});

export default scene({
    objects: [
        // Turn the cell diagonal through the chamber vertex onto -z.
        solid('cubes', {
            shape: honeycomb([4, 3, 5], {cut}).skeleton({edges, vertices}),
            material: copper.where(glsl`partData == HONEYCOMB_VERTEX`, enamel),
        }).rotateX(-144).rotateY(-Math.atan(1/Math.sqrt(2))*180/Math.PI).rotateZ(25),
    ],
    lights: [
        sphereLight({
            name: 'key',
            at: [-0.44, 0.35, -0.14],
            radius: 0.135,
            power: 7,
            color: [1, 0.89, 0.77],
        }),
        sphereLight({
            name: 'fill',
            at: [0.37, 0.1, 0.01],
            radius: 0.095,
            power: 4,
            color: [0.69, 0.87, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.13, 0.15, 0.17], bottom: [0.008, 0.009, 0.012]},
    march: {epsilon: 0.000009, normalEpsilon: 0.000018, maxSteps: 430},
});
