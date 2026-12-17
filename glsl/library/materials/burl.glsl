// Buds draw the growth rings inward, forming knots.
vec3 burlColor(vec3 q, float ringsPerUnit, float figure){
    vec3 p = fieldWarp(2.6*q, 0.66) / 2.6;
    float bud = worley(p * vec3(1., 1., 0.34), 3.6);
    float knot = 1. - smoothstep(0., 0.55, bud);
    float radius = length(p.yz + vec2(0.22, 0.54)) - 0.23*figure*knot;

    float ring = ringsPerUnit * radius;
    float pigment = valueNoise(vec3(1.8*ring, 1.5*p.x, 0.));
    float fiber = fbm(vec3(13.*p.x, 86.*radius, 21.*p.y));
    float tone = 0.55*pigment + 0.65*fiber - 0.42*knot;
    return mix(vec3(0.041, 0.008, 0.003), vec3(0.52, 0.19, 0.054), smoothstep(0.09, 0.91, tone));
}
