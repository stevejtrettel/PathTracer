// Curly maple. A wave along the trunk compresses the rings into stripes.
float mapleRing(vec3 q, float ringsPerUnit, float figure, out float fiber, out float wave){
    vec3 p = q + vec3(0., 0.65, 0.9);
    float curl = fbm(p * vec3(3., 1.7, 2.));
    float phase = 39.*p.x + 11.*curl + 2.*p.y;
    wave = sin(phase) * smoothstep(0.2, 0.72, curl);
    p.z += figure * (0.026*wave + 0.09*fbm(2.*p));

    fiber = fbm(p * vec3(5., 105., 105.));
    return ringsPerUnit * length(p.yz);
}

float mapleHeight(vec3 q, float ringsPerUnit, float figure){
    float fiber, wave;
    float ring = mapleRing(q, ringsPerUnit, figure, fiber, wave);
    return 0.4*(0.5 - fiber) + 0.1*cos(2.*PI*ring);
}

vec3 mapleColor(vec3 q, float ringsPerUnit, float figure){
    float fiber, wave;
    float ring = mapleRing(q, ringsPerUnit, figure, fiber, wave);
    float latewood = pow(0.5 + 0.5*cos(2.*PI*ring), 5.);
    float tone = 0.47 + 0.25*figure*wave + 0.56*(fiber - 0.5) - 0.12*latewood;
    return mix(vec3(0.42, 0.19, 0.064), vec3(0.98, 0.77, 0.43), clamp(tone, 0., 1.));
}
