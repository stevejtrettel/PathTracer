// The trunk runs along x. A board cut off-axis shows the rings as arches.
float walnutRing(vec3 q, float ringsPerUnit, float figure, out float fiber, out float drift){
    vec3 p = q + vec3(0., 0.22, 0.73);
    drift = fbm(p * vec3(1.6, 3., 3.)) - 0.5;
    p.z += figure * (0.19*drift + 0.38*(1. - cos(p.x)));

    fiber = fbm(p * vec3(4., 98., 98.));
    return ringsPerUnit * length(p.yz);
}

float walnutHeight(vec3 q, float ringsPerUnit, float figure){
    float fiber, drift;
    float ring = walnutRing(q, ringsPerUnit, figure, fiber, drift);
    // Dark fibers and the latewood near the end of each ring sit lower.
    return 0.7*(0.5 - fiber) + 0.15*cos(2.*PI*(ring - 0.89));
}

vec3 walnutColor(vec3 q, float ringsPerUnit, float figure){
    float fiber, drift;
    float ring = walnutRing(q, ringsPerUnit, figure, fiber, drift);
    float age = fract(ring);
    float latewood = smoothstep(0.45, 0.92, age) * (1. - smoothstep(0.92, 1., age));
    float tone = 0.52 + 0.94*drift + 0.85*(fiber - 0.5) - 0.33*latewood;
    return mix(vec3(0.033, 0.009, 0.004), vec3(0.34, 0.14, 0.052), smoothstep(-0.1, 1., tone));
}
