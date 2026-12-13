// Curly maple. The fibres undulate across the trunk, compressing the
// rings into repeated stripes. mapleColor(q, 16.0, 0.7)
vec3 mapleColor(vec3 q, float ringsPerUnit, float figure){
    vec3 p = q + vec3(0.,0.65,0.9);
    float curl = fbm(p*vec3(3.,1.7,2.));
    float wave = sin(39.*p.x + 11.*curl + 2.*p.y)*smoothstep(0.2,0.72,curl);
    p.z += figure*(0.026*wave+0.09*fbm(2.*p));
    float ring = ringsPerUnit*length(p.yz);
    float latewood = pow(0.5+0.5*cos(6.283185*ring),5.);
    float fibers = fbm(p*vec3(5.,105.,105.));
    float lightness = 0.47+0.25*figure*wave+0.56*(fibers-0.5)-0.12*latewood;
    return mix(vec3(0.42,0.19,0.064),vec3(0.98,0.77,0.43),clamp(lightness,0.,1.));
}
