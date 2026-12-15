// Both passes sample the same host rock and dark mica inclusions.
// The mica polishes away faster than the surrounding quartz and feldspar.
vec2 graniteMinerals(vec3 p, float mica){
    float rock = fbm(1.5*p);
    float dark = 1.-smoothstep(mica,mica+0.09,fbm(3.*p));
    return vec2(rock,dark);
}

// Positive bump height makes the grain look recessed.
float graniteHeight(vec3 q, float grains, float mica){
    vec2 mineral = graniteMinerals(grains*q,mica);
    return 0.30*mineral.y + 0.36*(0.5-mineral.x);
}

// graniteColor(q, 14.0, 0.25)
vec3 graniteColor(vec3 q, float grains, float mica){
    vec3 p = grains*q;
    vec2 mineral = graniteMinerals(p,mica);
    float rock = mineral.x, dark = mineral.y;
    float crystal = worley(p + 0.26*vec3(rock),1.);
    vec3 salt = mix(vec3(0.21,0.16,0.14),vec3(0.85,0.77,0.68),smoothstep(0.28,0.69,rock));
    vec3 pink = mix(vec3(0.41,0.21,0.15),vec3(0.95,0.6,0.45),rock);
    vec3 base = mix(pink,salt,smoothstep(0.31,0.43,crystal));
    return mix(base,vec3(0.024,0.023,0.035),dark);
}
