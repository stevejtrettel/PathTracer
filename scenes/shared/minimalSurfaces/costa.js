import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';

export function portrait(angle, crop){
    const radius = knob('radius', {
        label: 'Outer ends radius',
        min: 1.9,
        max: 3.1,
        value: crop,
    });
    const disk = knob('disk', {
        label: 'Middle disk radius',
        min: 1.9,
        max: 3.1,
        value: 3.05,
    });
    const lines = knob('lines', {
        label: 'Grid divisions',
        type: 'int',
        min: 0,
        max: 64,
        step: 2,
        value: 36,
    });
    const studio = glassStudio({glow: [0.4, 0.16, 0.054], center: [-2, -1]});
    studio.lights.push(quadLight({
        name: 'fill',
        at: [1, 1, 8],
        u: [2, 0, 0],
        v: [0, 2, 0],
        power: 3,
    }));
    const gold = metal({specular: [1, 0.68, 0.28], gloss: 0.72, roughness: 0.21});
    const glaze = gloss({
        diffuse: glsl`mix(
            vec3(0.015, 0.32, 0.29),
            vec3(0.005, 0.029, 0.091),
            smoothstep(0.3, 2.7, length(q)))`,
        gloss: 0.085,
        roughness: 0.21,
    });
    return scene({
        objects: [
            solid('porcelain', {
                shape: lib.costa({radius: 3.1, thickness: 0.022})
                    .modify(glsl`max(d, costaTrim(q))`),
                scale: 0.56,
                rotate: {axis: [-0.1, 1, 0.32], angle},
                material: glaze.where(glsl`costaGilt(chartData, q)`, gold),
            }),
        ],
        environment: studio,
        glsl: [glsl`
            // The planar end lies in a central slab outside the handle.
            // Join the two cylinders within the empty gap between sheets.
            float costaTrim(vec3 p){
                float r = length(p.xz);
                float core = r - min(${radius}, ${disk});
                float mid = max(r - ${disk}, abs(p.y) - 0.86);
                float ends = max(r - ${radius}, 0.86 - abs(p.y));
                return min(core, min(mid, ends));
            }

            // Compensate for stretching near the ends of the parameter grid.
            bool costaGilt(vec4 data, vec3 p){
                vec2 d = abs(fract(data.xy*float(${lines}) + 0.5) - 0.5);
                float width = clamp(0.35/data.w, 0.016, 0.085);
                return length(p.xz) > (abs(p.y) < 0.86 ? ${disk} : ${radius}) - 0.018
                    || (${lines} > 0 && min(d.x, d.y) < width);
            }
        `],
        march: {epsilon: 0.00006, normalEpsilon: 0.00016, maxSteps: 300},
    });
}
