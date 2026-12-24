import {scene, solid, trace, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {glass, metal, gloss, quadLight} from '../../../js/presets/index.js';
import source from './glass.glsl?raw';

const {castPage} = shapes(source);
const width = knob('wall', {
    label: 'Glass thickness (half-width in F)',
    min: 0.018,
    max: 0.1,
    step: 0.001,
    value: 0.082,
});
const ior = knob('indexGlass', {
    label: 'Glass index',
    min: 1,
    max: 1.7,
    value: 1.47,
});

const offset = glsl`q.xy - vec2(3.9, -2.5)`;
const glow = glsl`vec3(0.006, 0.009, 0.015)
    + vec3(0.72, 0.34, 0.135)*exp(-0.09*dot(${offset}, ${offset}))`;

export default scene({
    objects: [
        solid('casting', {
            shape: castPage({width}),
            rotate: {axis: [0.96074, 0.11796, 0.25112], angle: 89.59},
            // Beyond this sphere Re F > 0.16, outside both regions.
            bound: glsl`length(q) - 4.5`,
            materials: {
                seam: metal({specular: [0.96, 0.66, 0.32], gloss: 0.73, roughness: 0.18}),
                crystal: glass({
                    ior,
                    tint: [0.055, 0.52, 0.61],
                    depth: 0.32,
                    roughness: 0.004,
                }),
            },
        }),
    ],
    environment: [
        trace.quad('backdrop', {
            at: [0, 0, -9], u: [15, 0, 0], v: [0, 15, 0],
            material: gloss({diffuse: [0, 0, 0], gloss: 0, emit: glow}),
        }),
    ],
    sky: {type: 'gradient', top: [0.18, 0.23, 0.32], bottom: [0.003, 0.005, 0.009]},
    lights: [
        quadLight({
            name: 'window',
            at: [-4, 3, 2],
            u: [1, 0, 1.65],
            v: [0, 2.6, 0],
            color: [1, 0.82, 0.6],
            power: 6,
        }),
        quadLight({
            name: 'rim',
            at: [5.5, 1, -3.1],
            u: [0.28, 0, 0.59],
            v: [0, 3.2, 0],
            color: [0.78, 0.9, 1],
            power: 8,
        }),
        quadLight({
            name: 'ribbon',
            at: [0, 4, -2],
            u: [3.2, 0, 0],
            v: [0, 0.16, 0.36],
            power: 9,
        }),
    ],
    march: {epsilon: 0.00004, maxSteps: 850},
});
