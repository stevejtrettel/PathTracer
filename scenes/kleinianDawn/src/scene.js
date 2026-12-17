import {scene, solid, knob, glsl, trace} from '../../../js/scenegen/index.js';
import {kleinianSeahorse, gloss, metal, quadLight} from '../../../js/presets/index.js';
import settings from './settings.js';

const detail = knob('detail', {
    label: 'Iterations',
    type: 'int',
    min: 20,
    max: 90,
    value: 70,
});

// The studio is fixed in the saved portrait frame. The lens looks down -Z.
const {position, facing: m} = settings.camera;
const vector = (x, y, z) => position.map((_, i) => x*m[3*i] + y*m[3*i + 1] + z*m[3*i + 2]);
const place = (x, y, z) => vector(x, y, z - 1.6).map((v, i) => v + position[i]);

const gold = metal({specular: [0.99, 0.57, 0.22], gloss: 0.88, roughness: 0.145});
const enamel = gloss({
    diffuse: glsl`mix(
        vec3(0.005, 0.047, 0.084),
        vec3(0.022, 0.55, 0.51),
        smoothstep(0.02, 0.39, orbitTrapData.y)
    )`,
    gloss: 0.11,
    roughness: 0.137,
});

export default scene({
    objects: [
        solid('spiral', {
            shape: kleinianSeahorse({
                kleinR: 1.89,
                kleinI: 0.1,
                iterations: detail,
                offset: [-0.86, 1.16, 1.76],
            }),
            material: enamel.where(glsl`orbitTrapData.y < 0.014`, gold),
        }),
    ],
    lights: [
        quadLight({
            name: 'bounce',
            at: place(0.72, -0.6, 0.7),
            u: vector(0.35, 0, -0.35),
            v: vector(0, 0.55, 0),
            color: [0.34, 0.76, 1],
            power: 2.35,
        }),
        quadLight({
            name: 'window',
            at: place(-2.3, 1.8, 1.4),
            u: vector(0.6, 0, 0.8),
            v: vector(0, 1.2, 0),
            color: [0.66, 0.86, 1],
            power: 5.8,
        }),
        quadLight({
            name: 'rim',
            at: place(1.6, 0.5, -1.6),
            u: vector(0.28, 0, 0.28),
            v: vector(0, 1.5, 0),
            color: [1, 0.48, 0.18],
            power: 16,
        }),
        quadLight({
            name: 'strip',
            at: place(0, 1.8, -0.5),
            u: vector(1.5, 0, 0),
            v: vector(0, 0.06, 0.19),
            color: [1, 0.9, 0.7],
            power: 6,
        }),
    ],
    environment: trace.quad('glow', {
        at: place(0.44, -0.26, -4),
        u: vector(6, 0, 0),
        v: vector(0, 6, 0),
        material: gloss({
            diffuse: [0, 0, 0],
            gloss: 0,
            emit: glsl`vec3(0.004, 0.009, 0.022) + vec3(0.49, 0.144, 0.038)*exp(-2.6*dot(q, q))`,
        }),
    }),
    sky: {type: 'gradient', top: [0.052, 0.1, 0.17], bottom: [0.004, 0.009, 0.017]},
    march: {epsilon: 0.000026, normalEpsilon: 0.000042, maxSteps: 420},
});
