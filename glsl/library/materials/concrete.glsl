// Cement with darker and lighter aggregate chips, pores and pale pore rims.
vec3 concreteColor(vec3 q, float pores, float aggregate){
    // Uneven curing and fine sand give the cement its base tone.
    float wash = fbm(3.2*q) - 0.47;
    float sand = valueNoise(185.*q) - 0.5;
    vec3 cement = vec3(0.36, 0.344, 0.315) * (1. + 0.52*wash + 0.26*sand);

    // Pick out the lightest and darkest chips in the mix.
    float chip = fbm(42.*q);
    float light = smoothstep(0.59, 0.73, chip);
    float dark = 1. - smoothstep(0.21, 0.34, chip);
    cement *= 1. + aggregate*(light - dark);

    // Measure distance in pore radii. A thin pale lip surrounds each hole.
    float radius = pores * smoothstep(0.22, 0.68, fbm(6.*q));
    if(radius <= 0.) return cement;
    float d = worley(q, 12.) / radius;
    float hole = 1. - smoothstep(0.48, 1., d);
    float lip = 1. - smoothstep(0., 0.21, abs(d - 1.));
    return cement * (1. - 0.88*hole + 0.22*lip);
}
