// Tidal charts. The longer the critical orbit stays inside radius 4,
// the higher the terrace. A fine brass seam separates the enamel layers.
import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, sphereLight} from '../../../js/presets/index.js';

const rise = knob('terraceRise', {
    label: 'Terrace height',
    min: 0.025,
    max: 0.14,
    step: 0.005,
    value: 0.061,
});
const inlay = knob('brassSeams', {label: 'Brass seams', type: 'bool', value: true});
const chart = knob('showChart', {label: 'Trace periods 1 and 2', type: 'bool', value: true});

// Exact boundaries of the attracting fixed-point component and the
// period-two disk. The gradient converts the cardioid residual to a
// first-order distance, to keep the inlay nearly uniform.
const coast = glsl`
    bool onCoast(vec2 c){
        vec2 u = c - vec2(0.25, 0.);
        float s = dot(u, u);
        float f = s*(s + u.x) - 0.25*u.y*u.y;
        vec2 g = 2.*u*(2.*s + u.x) + vec2(s, -0.5*u.y);
        return abs(f) < 0.006*length(g) || abs(length(c + vec2(1, 0)) - 0.25) < 0.006;
    }
`;

const brass = metal({specular: metals.gold, gloss: 0.56, roughness: 0.24});
const layers = [
    [3, [0.01, 0.022, 0.094]],
    [4, [0.012, 0.073, 0.20]],
    [5, [0.012, 0.18, 0.32]],
    [6, [0.013, 0.29, 0.35]],
    [8, [0.047, 0.435, 0.40]],
    [11, [0.21, 0.60, 0.48]],
    [16, [0.54, 0.76, 0.57]],
    [26, [0.89, 0.71, 0.42]],
];

const terraces = layers.map(([iterations, diffuse], i) => {
    const enamel = gloss({diffuse, gloss: 0.04, roughness: 0.25})
        .where(glsl`${inlay} && q.z < -0.23*${rise}`, brass);
    const top = i === layers.length - 1;
    return solid('tide' + i, {
        at: [0, 0, glsl`${i + 0.5}*${rise}`],
        shape: lib.mandelbrotCutout({iterations, halfDepth: glsl`0.5*${rise} - 0.0002`}),
        material: top ? enamel.where(glsl`${chart} && onCoast(q.xy)`, brass) : enamel,
    });
});

export default scene({
    glsl: [coast],
    objects: [
        ...terraces,
        solid('slate', {
            at: [0, 0, -0.001],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: gloss({diffuse: [0.017, 0.023, 0.042], gloss: 0.012, roughness: 0.36}),
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-4, 1, 4], radius: 1.65, power: 4.5, color: [1, 0.9, 0.75]}),
        sphereLight({name: 'edge', at: [4, -0.8, 2.8], radius: 1.5, power: 4, color: [0.58, 0.8, 1]}),
    ],
    sky: {type: 'gradient', top: [0.67, 0.77, 0.86], bottom: [0.12, 0.17, 0.25]},
    march: {epsilon: 0.000035, normalEpsilon: 0.00006, maxSteps: 580, maxDist: 30},
});
