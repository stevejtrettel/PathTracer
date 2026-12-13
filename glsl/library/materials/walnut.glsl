// The trunk runs along x. A board cut off-axis exposes the growth rings
// as arches. Move the core toward z=0 for a quarter turn of the grain.
// walnutColor(q, 11.0, 0.75)
vec3 walnutColor(vec3 q, float ringsPerUnit, float figure){
    vec3 p = q + vec3(0.,0.22,0.73);
    float drift = fbm(p*vec3(1.6,3.,3.))-0.5;
    p.z += figure*(0.19*drift + 0.38*(1.-cos(p.x)));
    float ring = ringsPerUnit*length(p.yz);
    float latewood = smoothstep(0.45,0.92,fract(ring))*(1.-smoothstep(0.92,1.,fract(ring)));
    float fiber = fbm(p*vec3(4.,98.,98.));
    float tone = 0.52 + 0.94*drift + 0.85*(fiber-0.5) - 0.33*latewood;
    return mix(vec3(0.033,0.009,0.004),vec3(0.34,0.14,0.052),smoothstep(-0.1,1.,tone));
}
