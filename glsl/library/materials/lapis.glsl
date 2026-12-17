// The blue stone, calcite and pyrite follow the same folded beds.
float lapisBed(vec3 q){
    float bed = q.y + 0.43*q.x - 0.24*q.z;
    bed += 0.62*fbm(2.1*q) + 0.075*fbm(19.*q);
    return 1.7*bed;
}

// A seam runs through the middle of each bed.
float lapisSeam(float bed){
    return abs(fract(bed) - 0.5);
}

bool lapisPyrite(vec3 q, float flecks){
    if(flecks <= 0.) return false;

    // Flatten the grains along the bedding and enlarge them near seams.
    vec3 p = vec3(q.x, 1.9*(q.y + 0.43*q.x), q.z);
    float seam = lapisSeam(lapisBed(q));
    float size = mix(0.57, 0.21, smoothstep(0., 0.18, seam)) * fbm(6.*q);
    float fracture = smoothstep(0.25, 0.62, fbm(68.*q));
    return worley(p, 10.) < flecks*size*(0.46 + 0.88*fracture);
}

float lapisWidth(vec3 q, float calcite){
    return calcite * smoothstep(0.33, 0.68, fbm(4.*q + 3.));
}

float lapisHeight(vec3 q, float calcite){
    // A fixed slope lets the groove taper away as the vein narrows.
    float seam = lapisSeam(lapisBed(q));
    return 0.36 * smoothstep(0., 0.095, lapisWidth(q, calcite) - seam);
}

vec3 lapisColor(vec3 q, float calcite){
    // Stretch the blue mottling along the beds.
    float bed = lapisBed(q);
    vec3 strata = vec3(1.6*q.x, 10.*bed, 1.6*q.z);
    float mineral = fbm(strata);
    vec3 ink = vec3(0.014, 0.026, 0.084);
    vec3 denim = vec3(0.087, 0.16, 0.36);
    vec3 stone = mix(ink, denim, smoothstep(0.27, 0.66, mineral));

    // Pale slivers border the broken calcite.
    float seam = lapisSeam(bed);
    float width = lapisWidth(q, calcite);
    float fringe = 1. - smoothstep(0., 0.09 + width, seam);
    stone = mix(stone, vec3(0.31, 0.37, 0.46), fringe*fbm(5.*strata));
    if(width <= 0.) return stone;
    float chalk = 1. - smoothstep(0., width, seam);
    return mix(stone, vec3(0.78, 0.76, 0.67), chalk);
}
