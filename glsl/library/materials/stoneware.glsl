// Iron spots bleed into a honey-colored halo.
vec3 stonewareColor(vec3 q, float grains, float iron){
    vec3 p = grains*q;
    float clay = 0.68*fbm(0.43*p) + 0.32*fbm(7.*p);
    vec3 body = mix(vec3(0.56, 0.36, 0.19), vec3(0.98, 0.88, 0.69), clay);

    float radius = iron * smoothstep(0.16, 0.76, fbm(0.55*p));
    if(radius <= 0.) return body;

    float distanceToSpot = worley(p, 1.) + 0.05*(fbm(5.*p) - 0.5);
    float halo = 1. - smoothstep(0., 1.8*radius, distanceToSpot);
    float spot = 1. - smoothstep(0.58*radius, radius, distanceToSpot);
    vec3 rim = mix(body, vec3(0.45, 0.13, 0.025), halo);
    return mix(rim, vec3(0.047, 0.012, 0.004), spot);
}
