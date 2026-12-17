// Intersect two offset growth fronts. The crease runs through every band.
float agateRadius(vec3 q, float distortion){
    vec3 p = q * vec3(0.87, 1.12, 1.) + vec3(0.14, -0.08, -0.18);
    // Subtract the mean warp so distortion leaves the cavity centered.
    vec3 warped = (fieldWarp(1.8*p, distortion) - 0.47*distortion) / 1.8;
    float inner = length(warped);
    float outer = length(warped + vec3(-0.26, 0.14, 0.04)) - 0.18;
    return max(inner, outer) + 0.012*(fbm(14.*p) - 0.47);
}

// Vary the deposition rate, then sample broad washes and fine ribbons.
float agateLayer(float radius, float bands, out float wash, out float ribbon){
    float layer = bands * radius;
    layer += 0.61*(valueNoise(vec3(0.72*layer, 4., 3.)) - 0.5);
    wash = valueNoise(vec3(0.68*layer, 1., 3.));
    ribbon = valueNoise(vec3(3.4*layer, 5., 2.));
    return layer;
}

float agateHeight(vec3 q, float bands, float distortion){
    float radius = agateRadius(q, distortion);
    float wash, ribbon;
    agateLayer(radius, bands, wash, ribbon);
    float relief = 0.20*(0.5 - wash) + 0.28*(0.5 - ribbon);
    return relief * smoothstep(0.15, 0.18, radius);
}

vec3 agateColor(vec3 q, float bands, float distortion){
    float radius = agateRadius(q, distortion);
    float wash, ribbon;
    float layer = agateLayer(radius, bands, wash, ribbon);
    float seam = smoothstep(0.69, 0.94, valueNoise(vec3(5.8*layer, 2., 7.)));

    vec3 rust = mix(vec3(0.055, 0.01, 0.023), vec3(0.78, 0.22, 0.092), smoothstep(0.15, 0.8, wash));
    vec3 ivory = vec3(0.96, 0.77, 0.55);
    vec3 shell = mix(rust, ivory, 0.45*ribbon*ribbon*ribbon + 0.54*seam);
    vec3 core = vec3(0.82, 0.66, 0.56) * (0.62 + 0.55*fbm(42.*q));
    return mix(core, shell, smoothstep(0.15, 0.18, radius));
}
