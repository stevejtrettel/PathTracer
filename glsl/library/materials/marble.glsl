// A broad shadow follows each main vein. Hairlines cross the same folds.
vec3 marbleColor(vec3 q, float width, float folding){
    vec3 p = fieldWarp(1.4*q, folding);
    float cloud = fbm(3.*p);
    float bed = p.x - 0.65*p.y + 0.4*p.z + 0.45*cloud + 0.06*fbm(24.*p);

    float seam = abs(bed - round(bed));
    float vein = 1. - smoothstep(0., max(width, 0.0001), seam);
    float shadow = 1. - smoothstep(0., 0.16, seam);
    float fine = abs(fract(2.8*bed + 0.6*cloud) - 0.5);
    float hairline = 1. - smoothstep(0., 0.018, fine);

    vec3 chalk = mix(vec3(0.53, 0.57, 0.61), vec3(0.97, 0.92, 0.83), cloud);
    float ink = 0.64*vein + 0.29*shadow + 0.32*hairline;
    return mix(chalk, vec3(0.046, 0.057, 0.081), min(ink, 1.));
}
