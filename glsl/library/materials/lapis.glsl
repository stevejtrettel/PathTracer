// The pale calcite and metallic pyrite follow the same folded beds.
float lapisBed(vec3 q){
    float bed = q.y + 0.43*q.x - 0.24*q.z;
    bed += 0.62*fbm(2.1*q) + 0.075*fbm(19.*q);
    return 1.7*bed;
}

// A threshold on crystal size. Larger grains collect along the seams.
bool lapisPyrite(vec3 q, float flecks){
    float seam = 1.-smoothstep(0.,0.18,abs(fract(lapisBed(q))-0.5));
    float size = (0.21+0.36*seam)*fbm(6.*q);
    vec3 p = vec3(q.x, 1.9*(q.y+0.43*q.x), q.z);
    // Break up each oval into a cluster with a ragged edge.
    float grain = worley(p, 10.);
    float fracture = smoothstep(0.25,0.62,fbm(68.*q));
    return grain < flecks*size*(0.46+0.88*fracture);
}

float lapisWidth(vec3 q, float calcite){
    return calcite*smoothstep(0.33,0.68,fbm(4.*q+3.));
}

float lapisHeight(vec3 q, float calcite){
    float seam = abs(fract(lapisBed(q))-0.5);
    // Thin calcite slivers cut more shallowly. A fixed transition keeps
    // the slope finite where a vein pinches out to nothing.
    return 0.36*smoothstep(0.,0.095,lapisWidth(q,calcite)-seam);
}

// lapisColor(q, 0.055) gives the stone alone.
vec3 lapisColor(vec3 q, float calcite){
    float bed = lapisBed(q);
    float seam = abs(fract(bed)-0.5);

    // Sample slowly along the beds and rapidly across them.
    vec3 strata = vec3(1.6*q.x, 10.*bed, 1.6*q.z);
    float mineral = 0.72*fbm(strata) + 0.28*fbm(4.*strata);
    vec3 ink = vec3(0.014,0.026,0.084);
    vec3 denim = vec3(0.087,0.16,0.36);
    vec3 stone = mix(ink,denim,smoothstep(0.27,0.66,mineral));

    // Pale slivers of the surrounding rock border the broken calcite.
    float width = lapisWidth(q,calcite);
    float fringe = 1.-smoothstep(0.,0.09+width,seam);
    stone = mix(stone,vec3(0.31,0.37,0.46),fringe*fbm(5.*strata));
    if(width <= 0.) return stone;
    float chalk = 1.-smoothstep(0.,width,seam);
    return mix(stone,vec3(0.78,0.76,0.67),chalk);
}
