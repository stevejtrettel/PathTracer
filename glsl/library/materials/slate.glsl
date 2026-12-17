// Each integer marks a split between sheets of slate.
float slateBed(vec3 q, float layers, out float drift, out float cleft){
    drift = fbm(2.6*q) - 0.47;
    cleft = fbm(13.*q) - 0.47;
    float depth = q.z + 0.24*q.y + 0.075*q.x + 0.16*drift + 0.035*cleft;
    return layers * depth;
}

float slateSheet(float index){
    return fieldHash(vec3(index, 2., 4.));
}

float slateHeight(vec3 q, float contrast, float layers){
    float drift, cleft;
    float bed = slateBed(q, layers, drift, cleft);

    // Ease between adjacent heights within 11% of a split.
    float split = floor(bed + 0.5);
    float across = smoothstep(-0.11, 0.11, bed - split);
    float sheet = mix(slateSheet(split - 1.), slateSheet(split), across);
    float relief = 0.53*(0.5 - sheet) - 0.22*drift - 0.20*cleft;
    return clamp(contrast, 0., 1.) * relief;
}

vec3 slateColor(vec3 q, float contrast, float layers){
    float drift, cleft;
    float bed = slateBed(q, layers, drift, cleft);

    // Each sheet has its own tone and a broken pale edge.
    float sheet = slateSheet(floor(bed));
    float edge = abs(bed - round(bed));
    float split = (1. - smoothstep(0., 0.046, edge)) * smoothstep(-0.12, 0.16, cleft);
    float grain = fbm(vec3(8.*q.x, 12.*q.y, 10.*bed)) - 0.47;
    float tone = 0.32*(sheet - 0.5) + 0.69*drift + 0.48*grain + 0.38*split;

    vec3 charcoal = vec3(0.017, 0.023, 0.034);
    vec3 ash = vec3(0.135, 0.158, 0.172);
    return mix(charcoal, ash, clamp(0.35 + contrast*tone, 0., 1.));
}
