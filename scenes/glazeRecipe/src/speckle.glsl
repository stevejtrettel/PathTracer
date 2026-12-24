vec3 speckle(vec3 q, float frequency, vec3 base) {
    float d = worley(q, frequency);
    float blend = smoothstep(0.20, 0.24, d);
    return mix(vec3(0.04, 0.014, 0.006), base, blend);
}
