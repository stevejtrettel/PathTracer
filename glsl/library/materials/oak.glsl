// White oak. Cut across x for end grain. oakColor(q, 9.0, 0.8)
vec3 oakColor(vec3 q, float ringsPerUnit, float rays){
    vec3 p = q + vec3(0.,0.37,0.86);
    p.z += 0.12*(fbm(1.8*p)-0.5) + 0.16*(1.-cos(1.5*p.x));
    float radius = length(p.yz);
    float ring = ringsPerUnit*radius;

    // The spring growth has larger, darker pores along the trunk.
    float spring = 1.-smoothstep(0.,0.29,abs(fract(ring)-0.5));
    float fiber = fbm(p*vec3(5.,76.,76.));
    float pores = spring*smoothstep(0.35,0.68,fiber);
    float tone = 0.48 + 0.30*valueNoise(vec3(ring,0.,0.)) - 0.74*pores + 0.64*(fiber-0.5);
    vec3 grain = mix(vec3(0.135,0.054,0.015),vec3(0.72,0.44,0.19),clamp(tone,0.,1.));

    // Short pale rays run radially across the rings. The unit direction
    // is continuous around the trunk, including where an angle would wrap.
    vec2 direction = p.yz/max(radius,0.0001);
    float ray = valueNoise(vec3(7.*p.x,84.*direction));
    float fleck = smoothstep(0.69,0.89,ray)*smoothstep(0.28,0.68,fbm(5.*p));
    return mix(grain,vec3(0.86,0.65,0.38),clamp(rays*fleck,0.,1.));
}
