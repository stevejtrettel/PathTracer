import {scene, solid, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

const steps = knob('steps', {
    label: 'Replacements',
    type: 'int',
    min: 0,
    max: 60,
    value: 5,
});
const cut = knob('cut', {
    label: 'Keep centers below',
    min: -0.6,
    max: 1,
    value: 0.29,
});
const tilt = knob('tilt', {
    label: 'Plane tilt (°)',
    min: -90,
    max: 90,
    step: 1,
    value: 38,
});

const studio = glassStudio({glow: [0.15, 0.075, 0.035], center: [-2, -2]});
studio.lights.push(quadLight({
    name: 'fill',
    at: [1.4, 1.2, 4.5],
    u: [1.6, 0, -0.5],
    v: [0, 1.15, 0],
    color: [1, 0.94, 0.83],
    power: 3.6,
}));

export default scene({
    glsl: [glsl`
        vec3 soddyGlaze(float r){
            if(r > 0.4) return vec3(0.008, 0.165, 0.18);
            if(r > 0.23) return vec3(0.023, 0.067, 0.135);
            if(r > 0.07) return vec3(0.86, 0.78, 0.62);
            if(r > 0.04) return vec3(0.017, 0.10, 0.16);
            return vec3(0.53, 0.72, 0.71);
        }
    `],
    objects: [
        solid('packing', {
            rotate: {axis: [0, 0, 1], angle: -28},
            shape: lib.soddy({steps, cut, tilt}),
            material: gloss({
                diffuse: glsl`soddyGlaze(ballData.radius)`,
                gloss: 0.065,
                roughness: 0.27,
            })
                .where(glsl`ballData.radius > 0.052 && ballData.radius < 0.1`,
                    metal({specular: [1, 0.66, 0.31], gloss: 0.8, roughness: 0.2})),
        }),
    ],
    environment: studio,
    march: {epsilon: 0.000032, normalEpsilon: 0.00006, maxSteps: 430},
});
