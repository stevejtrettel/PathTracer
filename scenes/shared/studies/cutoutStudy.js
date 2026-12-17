import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, sphereLight, juliaCutout, mandelbrotCutout} from '../../../js/presets/index.js';

export function cutoutStudy(parameterPlane){
    const halfDepth = knob('halfDepth', {
        label: 'Half thickness',
        min: 0.02,
        max: 0.36,
        value: parameterPlane ? 0.105 : 0.076,
    });
    const gap = knob('clearance', {
        label: 'Lift above floor',
        min: 0,
        max: 0.55,
        value: 0.045,
    });
    const iterations = knob('orbitLimit', {
        type: 'int',
        label: 'Iterations',
        min: 3,
        max: parameterPlane ? 48 : 18,
        value: parameterPlane ? 32 : 10,
    });
    const shape = parameterPlane ? mandelbrotCutout({iterations, halfDepth}) : juliaCutout({
        c: knob('juliaC', {
            type: 'vec2',
            label: 'Parameter c',
            min: -2,
            max: 2,
            step: 0.001,
            value: [0, 1],
        }),
        iterations,
        halfDepth,
    });
    const enamel = knob('enamelColor', {
        type: 'color',
        label: 'Enamel',
        value: parameterPlane ? [0.008, 0.15, 0.19] : [0.34, 0.024, 0.065],
    });
    const edge = metal({specular: metals.gold, gloss: 0.64, roughness: 0.26});
    return scene({
        objects: [
            solid('cutout', {
                shape,
                material: gloss({diffuse: enamel, gloss: 0.06, roughness: 0.17})
                    .where(glsl`abs(q.z) < ${halfDepth} - 0.00025`, edge),
            }),
            solid('table', {
                at: [0, 0, glsl`-${halfDepth} - ${gap} - 0.0003`],
                shape: lib.halfSpace({normal: [0, 0, 1]}),
                material: gloss({diffuse: [0.45, 0.39, 0.32], gloss: 0.012, roughness: 0.35}),
            }),
        ],
        lights: [
            sphereLight({
                name: 'key',
                at: [-3, -0.7, 5],
                radius: 1.55,
                power: 6.5,
                color: [1, 0.94, 0.82],
            }),
            sphereLight({
                name: 'rim',
                at: [4, 0, 2.6],
                radius: 1.25,
                power: 4,
                color: [0.72, 0.87, 1],
            }),
        ],
        sky: {type: 'gradient', top: [0.49, 0.57, 0.69], bottom: [0.12, 0.14, 0.21]},
        march: {epsilon: 0.000025, normalEpsilon: 0.00006, maxSteps: 850, maxDist: 24},
    });
}
