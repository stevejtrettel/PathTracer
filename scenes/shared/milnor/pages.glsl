// A tube about the binding, where |F| < reach.
float eSevenBandDistance(vec3 p, float reach){
    return milnor_step(p, length(exceptionalValue(p)) - reach, 4, 4);
}

// The pages where the argument of F takes count equally spaced values.
float eSevenPagesDistance(vec3 p, int count, float phase){
    vec2 f = exceptionalValue(p);
    float a = (milnor_angle(f) - phase)*float(count);
    float delta = (fract(a + 0.5) - 0.5)*(2.*PI/float(count));
    return milnor_step(p, length(f)*sin(clamp(delta, -0.5*PI, 0.5*PI)), 4, 4);
}

int eSevenPagesPageData(vec3 q, int count, float phase){
    float a = (milnor_angle(exceptionalValue(q)) - phase)*float(count);
    return int(mod(floor(a + 0.5), float(count)));
}
