import {scene, surface, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {newtonCubic, gloss, metal, metals, sphereLight} from '../../../js/presets/index.js';

const explode = knob('explode', {
    label: 'Explode',
    min: 0,
    max: 1.2,
    step: 0.01,
    value: 1.2,
});
const cut = knob('cut', {
    label: 'Hide rear hemisphere',
    type: 'bool',
    value: true,
});
const scale = knob('scale', {
    label: 'Projection scale',
    min: 0.5,
    max: 5,
    value: 3.5,
});

// Stereographic coordinates with the positive real axis pointing up.
const seed = glsl`${scale}*vec2(q.z, -q.x)/max(1.e-7, length(q) - q.y)`;
const orbit = newtonCubic(seed, 48);
const pieces = [
    ['ivory', gloss({diffuse: [0.88, 0.78, 0.58], gloss: 0.08, roughness: 0.23})],
    ['lagoon', gloss({diffuse: [0.008, 0.31, 0.37], gloss: 0.15, roughness: 0.22})],
    ['copper', metal({specular: metals.copper, gloss: 0.92, roughness: 0.39})],
];

export default scene({
    objects: pieces.map(([name, material], root) => {
        // Move every component of a basin in its root's direction.
        const angle = 2*Math.PI*root/3;
        return surface(name, {
            at: [glsl`${-Math.sin(angle)}*${explode}`, 0, glsl`${Math.cos(angle)}*${explode}`],
            shape: lib.ball({radius: 1}),
            keep: glsl`(!${cut} || q.y <= 0.0) && ${orbit}.root == int(${root})`,
            front: material,
            back: material,
        });
    }),
    lights: [
        sphereLight({name: 'key', at: [-4, -4, 5], radius: 2.4, power: 5}),
        sphereLight({name: 'edge', at: [5, 1, 3], radius: 1.6, power: 6}),
        sphereLight({name: 'fill', at: [4, -1, -4], radius: 2, power: 1.9, color: [1, 0.55, 0.28]}),
    ],
    sky: {type: 'gradient', top: [0.014, 0.023, 0.044], bottom: [0.16, 0.19, 0.25]},
    march: {epsilon: 0.000025, normalEpsilon: 0.00006, maxSteps: 700, maxDist: 30},
});
