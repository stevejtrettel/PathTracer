// Orbicular jasper. A dark rind separates each pale center from the host.
vec3 jasperColor(vec3 q, float density, float radius){
    vec3 p = fieldWarp(density*q, 0.68);
    float d = worley(p, 1.) + 0.14*(fbm(6.*p) - 0.5);
    vec3 matrix = mix(vec3(0.012, 0.048, 0.044), vec3(0.19, 0.39, 0.29), fbm(p));
    vec3 ochre = mix(vec3(0.55, 0.15, 0.03), vec3(0.95, 0.76, 0.47), fbm(3.*p));
    float band = smoothstep(0.6, 0.95, cos(44.*d));
    vec3 core = mix(ochre, vec3(0.41, 0.095, 0.024), 0.55*band);
    vec3 orb = mix(core, vec3(0.095, 0.036, 0.016), smoothstep(radius - 0.09, radius, d));
    return mix(orb, matrix, smoothstep(radius, radius + 0.035, d));
}
