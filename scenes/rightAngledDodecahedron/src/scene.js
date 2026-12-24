import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, windowRoom, walnut} from '../../../js/presets/index.js';

const cut = knob('core', {
    label: 'Spherical cut',
    min: 0,
    max: 0.475,
    value: 0.438,
    step: 0.001,
});

// The five vertices of the lower face rest on the table. Project one
// vertex onto its face normal to find the height of the center.
const phi = (1 + Math.sqrt(5))/2;
const cosine = Math.sqrt((1 + 2/Math.sqrt(5))/3);
const h = Math.sqrt(1 + 2/phi)*cosine;
const height = cosine/(h + Math.sqrt(h*h - 1));
const tilt = Math.atan(1/phi)*180/Math.PI;

// Subtract the sphere without blending away the right angles at the edges.
const body = lib.hypDod({rCent: 0}).subtract(lib.ball({radius: cut}));
const ivory = gloss({diffuse: [0.84, 0.79, 0.69], gloss: 0.18, roughness: 0.12});
const gold = metal({specular: metals.gold, gloss: 0.79, roughness: 0.16});

export default scene({
    objects: [
        solid('dodecahedron', {
            at: [0, height, 0],
            rotate: {axis: [0, 0, 1], angle: tilt},
            shape: body,
            material: ivory.where(glsl`length(q) < ${cut} + 0.00015`, gold),
        }),
    ],
    environment: windowRoom({
        size: 0.84, windowZ: 1.3, power: 7,
        table: walnut({scale: 0.92, roughness: 0.31}),
    }),
    march: {epsilon: 0.000022, normalEpsilon: 0.000044, maxSteps: 480},
});
