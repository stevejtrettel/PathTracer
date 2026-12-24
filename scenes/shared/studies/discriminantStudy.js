import {scene, surface, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {isoline, metal, metals, gloss, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';

// The gold stripe follows a plane of constant z in control space.
// Isolate it to see the plane curve change as the control moves.
export function discriminantStudy(formula, {azimuth, elevation, roll = 0, height, realCut}){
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
        value: 0.015,
    });
    const isolate = knob('sectionOnly', {
        label: 'Section only',
        type: 'bool',
        value: false,
    });
    const radius = knob('windowRadius', {
        label: 'Sphere radius',
        min: 0.65,
        max: 1.8,
        value: 1.25,
    });
    const stripe = isoline(glsl`q.z`, {level: section, width});
    const gold = metal({specular: metals.gold, gloss: 0.72, roughness: 0.22});
    const glaze = side => gloss({
        diffuse: glsl`enamel(q.z/${radius}, ${side})`,
        gloss: 0.08, roughness: 0.19,
    }).where(glsl`${isolate} || ${stripe} || length(q) > ${radius} - 0.014`, gold);
    let clip = lib.ball({radius});
    if(realCut) clip = clip.modify(glsl`max(d, ${realCut})`);
    clip = clip.modify(glsl`(${isolate} ? max(d, abs(q.z - ${section}) - ${width}) : d)`);

    const studio = glassStudio({glow: [0.095, 0.052, 0.029], center: [-2, 1]});
    studio.lights.push(quadLight({
        name: 'fill', at: [0, 0.5, 5], u: [2, 0, 0], v: [0, 1.75, 0], power: 1.35,
    }));

    return scene({
        glsl: [glsl`
            // Both faces carry the same family of horizontal sections.
            vec3 enamel(float z, float side){
                float t = smoothstep(0.0, 0.95, abs(z));
                vec3 blue = mix(vec3(0.007, 0.048, 0.115), vec3(0.008, 0.42, 0.39), t);
                vec3 pearl = mix(vec3(0.11, 0.31, 0.32), vec3(0.79, 0.91, 0.73), t);
                float line = smoothstep(0.0, 0.075, abs(fract(18.0*z + 0.5) - 0.5));
                return mix(blue, pearl, side)*(0.58 + 0.42*line);
            }
        `],
        objects: [
            surface('discriminant', {
                shape: formula(),
                clip,
                front: glaze(0),
                back: glaze(1),
            }).rotateZ(-azimuth).rotateX(elevation - 90).rotateZ(roll),
        ],
        environment: studio,
        march: {epsilon: 0.000035, normalEpsilon: 0.00006, maxSteps: 620},
    });
}
