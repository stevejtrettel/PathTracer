import {trace, glsl} from '../../../js/scenegen/index.js';
import {gloss, quadLight} from '../../../js/presets/index.js';

export function glassStudio({glow, center}){
    const offset = glsl`(q.xy - ${center})`;
    const cool = glsl`(q.xy + vec2(3.0, 2.8))`;
    const paper = glsl`vec3(0.008, 0.013, 0.024)
        + vec3(0.018, 0.066, 0.105)*exp(-0.12*dot(${cool}, ${cool}))
        + ${glow}*exp(-0.165*dot(${offset}, ${offset}))`;
    // Fade out the edge of the paper for side views of the studio.
    const emit = glsl`mix(${paper}, getSky(normalize(p)), smoothstep(10.0, 32.0, length(q.xy)))`;
    return {
        environment: [
            trace.quad('backdrop', {
                at: [0, 0, -9], u: [48, 0, 0], v: [0, 48, 0],
                material: gloss({diffuse: [0, 0, 0], gloss: 0, emit}),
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
                at: [6.5, 0, -3.6],
                u: [0.39, 0, 0.55],
                v: [0, 3.2, 0],
                color: [0.78, 0.9, 1],
                power: 14,
            }),
            quadLight({
                name: 'strip',
                at: [3.1, -1.5, 4],
                u: [0.24, 0, -0.18],
                v: [0, 2.6, 0],
                color: [0.6, 0.83, 1],
                power: 5,
            }),
            quadLight({
                name: 'ribbon',
                at: [0, 4, -2],
                u: [3.2, 0, 0],
                v: [0, 0.16, 0.36],
                power: 9,
            }),
        ],
    };
}
