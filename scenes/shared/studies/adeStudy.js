import {scene, surface, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {ade, metal, metals, gloss, sphereLight} from '../../../js/presets/index.js';

// A common spherical window and two-sided glaze for each comparison.
export function adeStudy(examples, pigment){
    const level = knob('levelShift', {
        label: examples[0].fixedLevel == null ? 'Level' : 'Middle level',
        min: -0.25,
        max: 0.25,
        step: 0.001,
        value: 0,
    });
    const radius = knob('linkRadius', {
        label: 'Sphere radius',
        min: 0.4,
        max: 1.06,
        step: 0.005,
        value: 1,
    });
    const width = knob('bandWidth', {
        label: 'Gold band',
        min: 0.01,
        max: 0.1,
        step: 0.001,
        value: 0.035,
    });
    const links = knob('linksOnly', {label: 'Links only', type: 'bool', value: false});
    const window = lib.ball({radius}).shell({
        inward: glsl`(${links} ? ${width} : 2.0*${radius})`,
        outward: 0,
    });
    const gold = metal({specular: metals.gold, gloss: 0.63, roughness: 0.2});
    const face = diffuse => gloss({diffuse, gloss: 0.12, roughness: 0.145})
        .where(glsl`${links} || length(q) >= ${radius} - ${width}`, gold);

    return scene({
        objects: examples.map(({type, signs, fixedLevel, tilt, yaw, height = 0}, i) =>
            surface('study' + i, {
                at: [2.26*(i - 1), height, 0],
                shape: ade(type, {signs, level: fixedLevel ?? level})
                    .rotate([0, 0, 1], yaw).rotate([1, 0, 0], tilt),
                clip: window,
                bound: glsl`length(q) - ${radius}`,
                front: face(pigment),
                back: face([0.89, 0.73, 0.51]),
            })),
        lights: [
            sphereLight({
                name: 'key',
                at: [-3.8, 5, 4],
                radius: 2.8,
                power: 5.2,
                color: [1, 0.93, 0.83],
            }),
            sphereLight({
                name: 'rim',
                at: [3, 4, -3],
                radius: 2.3,
                power: 8,
                color: [0.64, 0.85, 1],
            }),
            sphereLight({
                name: 'fill',
                at: [3, -4, 3],
                radius: 2.3,
                power: 2.3,
            }),
        ],
        sky: {type: 'gradient', top: [0.14, 0.22, 0.31], bottom: [0.016, 0.024, 0.054]},
        march: {epsilon: 0.00005, maxSteps: 580},
    });
}
