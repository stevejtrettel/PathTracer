import {scene, solid, knob, trace, glsl} from '../../../js/scenegen/index.js';
import {kleinianSpiralBox, gloss, metal, quadLight} from '../../../js/presets/index.js';
import settings from './settings.js';

const iterations = knob('detail', {
    label: 'Iterations',
    type: 'int',
    min: 8,
    max: 90,
    value: 64,
});
const cool = knob('cool', {label: 'Warm backlight', type: 'bool', value: true});

const stone = gloss({
    diffuse: glsl`mix(
        vec3(0.023, 0.12, 0.17),
        vec3(0.23, 0.59, 0.66),
        smoothstep(0.0, 0.42, orbitTrapData.y)
    )`,
    emit: glsl`vec3(0.002, 0.014, 0.026)*smoothstep(0.0, 0.32, orbitTrapData.y)`,
    gloss: 0.18,
    roughness: 0.115,
});
const gold = metal({specular: [0.98, 0.62, 0.23], gloss: 0.82, roughness: 0.16});

// Place the studio in the saved camera frame, around the nearest curl.
const {position, facing: m} = settings.camera;
const vector = (x, y, z) => position.map((_, i) => x*m[3*i] + y*m[3*i + 1] + z*m[3*i + 2]);
const D = 0.39;
const place = (x, y, z) => vector(x, y, z - D).map((v, i) => v + position[i]);
const backlight = glsl`${cool} ? vec3(0.36, 0.111, 0.024) : vec3(0.018, 0.11, 0.18)`;
const center = [-0.35366, 1, 0];

export default scene({
    objects: [
        solid('spiral', {
            // Enlarge the entire orbit so the small curls clear the marching tolerance.
            shape: kleinianSpiralBox({
                kleinR: 1.965295,
                kleinI: 0.0182628,
                iterations,
                offset: center,
                inversionCenter: center,
                inversionRadius: 0.8,
                fudge: 0.24,
            }).scale(20),
            material: stone.where(glsl`orbitTrapData.y < 0.024`, gold),
        }),
    ],
    lights: [
        quadLight({
            name: 'key',
            at: place(0.02, 0.16, 0.47),
            u: vector(0.18, 0, 0.01),
            v: vector(0, 0.135, 0),
            color: [0.55, 0.84, 1],
            power: 1.95,
        }),
        quadLight({
            name: 'edge',
            at: place(0.165, -0.04, 0.28),
            u: vector(0.06, 0, -0.042),
            v: vector(0, 0.2, 0),
            color: [1, 0.64, 0.25],
            power: 3.2,
        }),
    ],
    environment: trace.quad('horizon', {
        at: place(-0.06, 0.04, -3),
        u: vector(6, 0, 0),
        v: vector(0, 6, 0),
        material: gloss({
            diffuse: [0, 0, 0],
            gloss: 0,
            emit: glsl`vec3(0.003, 0.006, 0.015) + (${backlight})*exp(-4.2*dot(q, q))`,
        }),
    }),
    sky: {type: 'gradient', top: [0.32, 0.53, 0.72], bottom: [0.038, 0.08, 0.15]},
    march: {epsilon: 0.000025, normalEpsilon: 0.00006, maxSteps: 540},
});
