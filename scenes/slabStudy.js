import {scene, solid, lib, trace, glsl} from '../js/scenegen/index.js';
import {matte, quadLight, gloss} from '../js/presets/index.js';

const slab = lib.box({halfSize: [2.54, 0.235, 1.38]}).round(0.055);

// With the color off, hide metallic inclusions too. Only the host's
// reflection and relief remain.
export function sampleCoat(material, color, roughness, variation){
    const host = material.otherwise ?? material;
    const surface = host.surface;
    const coat = gloss({
        bump: host.bump,
        gloss: surface.gloss,
        diffuse: glsl`${color} ? ${surface.diffuse} : vec3(0.12)`,
        roughness: glsl`mix(${roughness}, ${surface.roughness}, ${variation})`,
    });
    if(!material.cases) return coat;
    return material.cases.reduceRight((base, [test, inclusion]) =>
        base.where(glsl`${color} && (${test})`, inclusion), coat);
}

// Keep the sample, light and viewing angle identical across material studies.
export function slabStudy(material){
    return scene({
        objects: [
            solid('slab', {
                at: [0, 0.29, 0],
                shape: slab,
                material,
            }),
        ],
        lights: [
            quadLight({
                name: 'window',
                at: [-3.69, 4.3, -5.22],
                u: [1.1, 0, -0.78],
                v: [0, 1.68, 0],
                color: [0.85, 0.93, 1],
                power: 3.65,
            }),
            quadLight({
                name: 'softbox',
                at: [6, 5.6, 0.2],
                u: [0, 0, -3.5],
                v: [-2.2, 2.6, 0],
                color: [1, 0.88, 0.73],
                power: 3.75,
            }),
            quadLight({
                name: 'fill',
                at: [-4, 3, 7],
                u: [3, 0, 1.7],
                v: [0, 2.7, 0],
                color: [1, 0.94, 0.86],
                power: 1.65,
            }),
        ],
        environment: trace.halfSpace('ground', {
            normal: [0, 1, 0],
            material: matte({diffuse: [0.033, 0.042, 0.051]}),
        }),
        sky: {type: 'gradient', top: [0.28, 0.32, 0.38], bottom: [0.065, 0.055, 0.047]},
        march: {epsilon: 0.00006},
    });
}

export const studySettings = {
    camera: {
        position: [4.388648, 5.494665, 7.601363],
        target: [0, 0.01, 0],
        facing: [
            0.8660254, -0.2649596, 0.424024,
            0, 0.8480481, 0.5299193,
            -0.5, -0.4589235, 0.7344312,
        ],
    },
    uiParams: {fov: 37.5, focusDistance: 10.05, aperture: 0.012, exposure: 1.05, maxBounces: 8},
};
