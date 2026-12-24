import {lib, glsl} from '../../../js/scenegen/index.js';

// The curved marcher stops at the boundary of its medium. Carve the disk
// out of space so even a ray looping behind the hole can hit its underside.
export const disk = (radius, inner) => lib.cylinder({radius, halfHeight: 0.018, rounding: 0.012})
    .subtract(lib.cylinder({radius: inner, halfHeight: 0.1, rounding: 0}));

export const fire = glsl`
    float grain(float x) {
        float i = floor(x);
        vec2 h = fract(sin(vec2(i, i+1.0)*73.15)*43113.4);
        return mix(h.x, h.y, smoothstep(0.0, 1.0, fract(x)));
    }

    vec3 embers(vec3 p, float fadeRadius, vec3 edge, vec3 core) {
        float r = length(p.xz);
        float a = atan(p.z, p.x);

        // Stretch fine streaks around the orbit. Fade the outer edge
        // and give one side of the disk a hotter, ivory highlight.
        float t = log(r);
        vec3 flow = vec3(6.0*cos(a), 6.0*sin(a), 23.0*t);
        float u = t + 0.065*(fbm(flow) - 0.5) + 0.019*sin(3.0*a + 22.0*t) + 0.008*sin(7.0*a - 14.0*t);
        float bands = grain(36.0*u) + 0.65*grain(132.0*u) + 0.4*grain(451.0*u);
        float heat = exp(1.75*(bands - 1.0) + 3.4*(fbm(2.0*flow) - 0.5) - 2.8*t - 1.4*cos(a));
        heat *= smoothstep(0.94, 1.06, r)*(1.0-smoothstep(fadeRadius*0.62, fadeRadius, r));
        return heat*mix(edge, core, smoothstep(0.3, 4.0, heat));
    }
`;
