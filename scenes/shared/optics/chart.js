import {glsl} from '../../../js/scenegen/index.js';
import {matte} from '../../../js/presets/index.js';

export const chart = matte({diffuse: glsl`engraving(q.xz)`});

export const engraving = glsl`
vec3 engraving(vec2 p) {
    vec3 ink = vec3(0.029, 0.043, 0.036);
    vec3 ochre = vec3(0.29, 0.094, 0.023);
    vec3 paper = vec3(0.74, 0.58, 0.34);
    float h = fbm(vec3(p*0.58, 7.1)) + 0.14*fbm(vec3(p*3.8, 21.0)) - 0.53;
    vec3 color = h > 0.0 ? paper : vec3(0.085, 0.21, 0.205);

    // Soundings follow the coast, with a finer hatch in deep water.
    if (abs(h) < 0.006) color = ink;
    else if (h < 0.0 && fract(h*26.0) < 0.1) color *= 0.49;
    else if (h > 0.0 && fract(h*16.0) < 0.075) color = mix(paper, ochre, 0.58);

    vec2 lines = abs(fract(1.6*p + 0.5) - 0.5);
    if (min(lines.x, lines.y) < 0.009) color = ink;
    if (abs(length(p) - 2.5) < 0.012) color = ochre;
    return color*(0.75 + 0.5*fbm(vec3(34.0*p, 1.5)));
}
`;
