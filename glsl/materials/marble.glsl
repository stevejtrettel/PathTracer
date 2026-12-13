// Two scales of broken seams in a cloudy ground. Width is in field units.
// marbleColor(q, 0.035, 0.55)
vec3 marbleColor(vec3 q, float width, float folding){
    vec3 p = fieldWarp(1.4*q, folding);
    float cloud = fbm(3.*p);
    float bed = p.x-0.65*p.y+0.4*p.z + 0.45*cloud + 0.06*fbm(24.*p);
    float d = abs(fract(bed+0.5)-0.5);
    float vein = 1.-smoothstep(0.,max(width,0.0001),d);
    float hairline = abs(fract(2.8*bed+0.6*cloud)-0.5);
    float shadow = 1.-smoothstep(0.,0.16,d);
    vec3 chalk = mix(vec3(0.53,0.57,0.61),vec3(0.97,0.92,0.83),cloud);
    float ink = 0.64*vein+0.29*shadow+0.32*(1.-smoothstep(0.,0.018,hairline));
    return mix(chalk,vec3(0.046,0.057,0.081),min(ink,1.));
}
