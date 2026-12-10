//-------------------------------------------------
// Field presets: noise height fields, with their bounds filled in
//
// A field has to declare a bound on its gradient and its range. For the
// noise these are |grad fbm(f*q)| <= 3.26*f and |grad fbm2(f*q)| <= 2.01*f
// (derived in glsl/tracer/math/noise.glsl), and this is the one place they
// are written.
//-------------------------------------------------

import {field, glsl, valueText} from '../scenegen/index.js';


//noise height centred on zero, in [-0.5, 0.5], for displacing a surface. It
//uses two octaves: a displacement is evaluated at every march step, and each
//extra octave costs more hashes and a larger gradient bound, which shortens
//the steps. freq is a knob or a number.
export function fbm2Height(name, freq){
    return field(`float ${name}(vec3 q){\n    return fbm2(${valueText(freq)}*q) - 0.5;\n}`,
                 {gradBound: glsl`2.01*${freq}`, range: [-0.5, 0.5]});
}

//the four-octave version: finer detail and about 1.6 times the gradient.
//Fine for colour; slower to march when used to displace.
export function fbmHeight(name, freq){
    return field(`float ${name}(vec3 q){\n    return fbm(${valueText(freq)}*q) - 0.5;\n}`,
                 {gradBound: glsl`3.26*${freq}`, range: [-0.5, 0.5]});
}
