// Height fields for displacement. Only constant frequencies and uniforms
// have the same coordinate stretch everywhere. See docs/material-fields.md for the bounds.
import {field, glsl, scalar, fail} from '../scenegen/index.js';

function noiseHeight(name, freq, noise, slope){
    if(!Number.isFinite(freq) && !freq?.__knob){
        fail(noise+'Height(): frequency must be a number or numeric knob');
    }
    const f = scalar(freq);
    // A negative frequency mirrors the pattern. Engraving divides by the
    // slope, so keep the bound positive even for a constant field.
    return field(glsl`
        float ${glsl([name])}(vec3 q){
            return ${glsl([noise])}(${f}*q) - 0.5;
        }
    `, {name, gradBound: glsl`max(${slope}*abs(${f}), 1e-6)`, range: [-0.5, 0.5]});
}

// Two octaves for cuts evaluated at every march step.
export function fbm2Height(name, freq){
    return noiseHeight(name, freq, 'fbm2', 2.33);
}

// Four octaves for finer detail at the cost of shorter march steps.
export function fbmHeight(name, freq){
    return noiseHeight(name, freq, 'fbm', 3.55);
}
