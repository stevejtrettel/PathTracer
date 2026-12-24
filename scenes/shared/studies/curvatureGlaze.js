import {knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, curvature} from '../../../js/presets/index.js';

const gain = knob('gain', {
    label: 'Curvature contrast',
    min: 0.02,
    max: 1.2,
    value: 0.36,
});
const contours = knob('contours', {
    label: 'Curvature contours',
    type: 'bool',
    value: true,
});

// Compress unbounded curvature into (-1, 1) while keeping the sign.
const field = glsl`(2.0/PI)*atan(${gain}*${curvature.gaussian})`;
export const glaze = gloss({diffuse: glsl`enamel(${field})`, roughness: 0.22, gloss: 0.065})
    .where(glsl`${contours} && abs(sin(6.0*PI*${field})) < 0.082`,
        gloss({diffuse: [0.014, 0.025, 0.04]}));

export const enamel = glsl`
    vec3 enamel(float k){
        vec3 cool = mix(vec3(0.005, 0.37, 0.39), vec3(0.012, 0.015, 0.11), smoothstep(0.26, 0.95, -k));
        vec3 warm = mix(vec3(0.96, 0.34, 0.052), vec3(0.32, 0.006, 0.04), smoothstep(0.26, 0.95, k));
        return mix(vec3(0.94, 0.82, 0.54), k < 0.0 ? cool : warm, smoothstep(0.0, 0.32, abs(k)));
    }
`;
