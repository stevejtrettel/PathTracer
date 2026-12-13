import {scene, solid, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

const steps = knob('steps', {label: 'Replacements', type: 'int', min: 0, max: 60, value: 5});
const cut = knob('cut', {label: 'Keep centres below', min: -0.6, max: 1, value: 0.4});
const tilt = knob('tilt', {label: 'Plane tilt (°)', min: -90, max: 90, step: 1, value: 12});

export default scene({
    glsl: [glsl`
        vec3 soddyGlaze(float r){
            if(r > 0.4) return vec3(0.01,0.29,0.28);
            if(r > 0.23) return vec3(0.83,0.185,0.075);
            if(r > 0.13) return vec3(0.95,0.68,0.34);
            if(r > 0.07) return vec3(0.85,0.8,0.67);
            if(r > 0.04) return vec3(0.048,0.14,0.29);
            return vec3(0.94,0.4,0.06);
        }
    `],
    objects: [
        solid('packing', {
            shape: lib.soddy({steps,cut,tilt}),
            material: gloss({diffuse: glsl`soddyGlaze(ballData.y)`, gloss: 0.09, roughness: 0.16}),
        }),
        solid('wall', {
            at: [0,0,-1.1], shape: lib.halfSpace({normal: [0,0,1]}),
            material: gloss({diffuse: [0.008,0.017,0.032], gloss: 0.01, roughness: 0.4}),
        }),
    ],
    lights: [sphereLight({at: [-2.4,2.8,3.8], radius: 1.8, power: 3.4})],
    sky: {type: 'gradient', top: [0.85,0.92,1], bottom: [0.17,0.14,0.13]},
    march: {epsilon: 0.000032, normalEpsilon: 0.00006, maxSteps: 430},
});
