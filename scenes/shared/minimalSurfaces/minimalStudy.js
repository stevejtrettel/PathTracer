import {scene, surface, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal, metals} from '../../../js/presets/index.js';

// Compare several level sets in the same light. The color change
// follows the sign of the equation. A thin gold band marks the spherical cut.
export function minimalStudy(studies, color){
    const trim = knob('goldBand', {
        label: 'Gold band',
        max: 0.08,
        step: 0.001,
        value: 0.031,
    });
    const gold = metal({specular: metals.gold, gloss: 0.78, roughness: 0.22});
    const face = diffuse => gloss({diffuse, gloss: 0.12, roughness: 0.16})
        .where(glsl`length(q) > 1.0 - ${trim}`, gold);
    return scene({
        objects: studies.map(({formula, scale, level, tilt, yaw = 0}, i) =>
            surface('study' + i, {
                at: [2.24*(i - (studies.length - 1)/2), 0, 0],
                shape: formula({level: level ?? 0}).scale(scale)
                    .rotate([0, 0, 1], yaw).rotate([1, 0, 0], tilt),
                clip: lib.ball({radius: 1}),
                front: face(color),
                back: face([0.88, 0.75, 0.56]),
            })),
        lights: [
            sphereLight({name: 'key', at: [-3, 5, 4], radius: 2.8, power: 4, color: [1, 0.91, 0.8]}),
            sphereLight({name: 'rim', at: [3, 4.5, -3], radius: 2, power: 6, color: [0.65, 0.86, 1]}),
            sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.2, power: 2}),
        ],
        sky: {type: 'gradient', top: [0.13, 0.22, 0.31], bottom: [0.014, 0.022, 0.055]},
        march: {epsilon: 0.00008, maxSteps: 450},
    });
}
