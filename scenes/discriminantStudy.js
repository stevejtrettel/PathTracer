import {scene, surface, lib, knob, glsl} from '../js/scenegen/index.js';
import {isoline, metal, metals, gloss, sphereLight} from '../js/presets/index.js';

// The gold stripe follows a plane of constant z in control space.
// Isolate it to see the plane curve change as the control moves.
export function discriminantStudy(formula, pigment, height, realCut){
    const section = knob('sectionHeight', {
        label: 'Section z',
        min: -1.15,
        max: 1.15,
        step: 0.005,
        value: height,
    });
    const width = knob('sectionWidth', {
        label: 'Band half width',
        min: 0.005,
        max: 0.06,
        step: 0.001,
        value: 0.023,
    });
    const isolate = knob('sectionOnly', {label: 'Section only', type: 'bool', value: false});
    const radius = knob('windowRadius', {
        label: 'Sphere radius',
        min: 0.65,
        max: 1.8,
        step: 0.01,
        value: 1.25,
    });
    const stripe = isoline(glsl`q.z`, {level: section, width});
    const gold = metal({specular: metals.gold, gloss: 0.62, roughness: 0.21});
    const glaze = diffuse => gloss({diffuse, gloss: 0.105, roughness: 0.135})
        .where(glsl`${isolate} || ${stripe} || length(q) > ${radius} - 0.025`, gold);
    let clip = lib.ball({radius});
    if(realCut) clip = clip.modify(glsl`max(d, ${realCut})`);
    clip = clip.modify(glsl`(${isolate} ? max(d, abs(q.z - ${section}) - ${width}) : d)`);

    return scene({
        objects: [
            surface('discriminant', {
                shape: formula(),
                clip,
                front: glaze(pigment),
                back: glaze([0.38, 0.23, 0.11]),
            }),
        ],
        lights: [
            sphereLight({
                name: 'key',
                at: [0, -0.5, 6.5],
                radius: 2.6,
                power: 3.4,
                color: [1, 0.92, 0.8],
            }),
            sphereLight({
                name: 'rim',
                at: [-4, 3, 1.5],
                radius: 2,
                power: 4,
                color: [0.66, 0.84, 1],
            }),
            sphereLight({
                name: 'fill',
                at: [5, -1, 3],
                radius: 2.4,
                power: 2.5,
            }),
        ],
        sky: {type: 'gradient', top: [0.16, 0.23, 0.34], bottom: [0.045, 0.065, 0.11]},
        march: {epsilon: 0.000035, normalEpsilon: 0.00006, maxSteps: 620},
    });
}
