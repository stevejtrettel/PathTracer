// Curving growth fronts around neighboring nodules. malachiteColor(q, 7.0, 0.3)
vec3 malachiteColor(vec3 q, float bands, float distortion){
    vec3 p = fieldWarp(q*vec3(1.45,1.9,1.6),distortion);
    float radius = worley(p,1.15);
    // Variation in deposition rate bends the stripes away from perfect circles.
    radius += 0.21*fbm(2.4*p)+0.045*fbm(9.*p);
    float layer = bands*radius;
    float shade = valueNoise(vec3(2.2*layer,0.6,2.));
    float stripe = 0.5+0.5*cos(6.283185*layer);
    float t = 0.61*shade+0.26*stripe+0.13*fbm(4.*p);
    vec3 green = mix(vec3(0.002,0.022,0.019),vec3(0.012,0.34,0.17),smoothstep(0.22,0.75,t));
    return mix(green,vec3(0.25,0.72,0.47),smoothstep(0.71,0.96,t));
}
