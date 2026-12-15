// The trunk runs along x. A board cut off-axis exposes the growth rings
// as arches. Return ring phase and fiber lightness for both cuts and color.
vec2 walnutGrain(vec3 q, float ringsPerUnit, float figure, out float drift){
    vec3 p = q + vec3(0.,0.22,0.73);
    drift = fbm(p*vec3(1.6,3.,3.))-0.5;
    p.z += figure*(0.19*drift + 0.38*(1.-cos(p.x)));
    return vec2(ringsPerUnit*length(p.yz), fbm(p*vec3(4.,98.,98.)));
}

float walnutHeight(vec3 q, float ringsPerUnit, float figure){
    float drift;
    vec2 g = walnutGrain(q, ringsPerUnit, figure, drift);
    // Dark fibers and the latewood just inside each ring sit lower.
    return 0.7*(0.5-g.y) + 0.15*cos(6.283185*(g.x-0.89));
}

// walnutColor(q, 11.0, 0.75)
vec3 walnutColor(vec3 q, float ringsPerUnit, float figure){
    float drift;
    vec2 g = walnutGrain(q, ringsPerUnit, figure, drift);
    float latewood = smoothstep(0.45,0.92,fract(g.x))*(1.-smoothstep(0.92,1.,fract(g.x)));
    float tone = 0.52 + 0.94*drift + 0.85*(g.y-0.5) - 0.33*latewood;
    return mix(vec3(0.033,0.009,0.004),vec3(0.34,0.14,0.052),smoothstep(-0.1,1.,tone));
}
