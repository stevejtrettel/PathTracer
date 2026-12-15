// Honed slate. The broad face skims the bedding, a cross cut reveals
// closely spaced sheets. slateColor(q, 1.0, 18.0)
float slateBed(vec3 q, float layers, out float drift, out float cleft){
    drift = fbm(2.6*q)-0.47;
    cleft = fbm(13.*q)-0.47;
    float depth = q.z + 0.24*q.y + 0.075*q.x + 0.16*drift + 0.035*cleft;
    return layers*depth;
}

float slateHeight(vec3 q, float contrast, float layers){
    float drift, cleft;
    float bed = slateBed(q,layers,drift,cleft);
    // Color can jump at an integer bed. For a continuous bump height,
    // interpolate the same two sheet values across a narrow ledge.
    float ledge = floor(bed+0.5)-1. + clamp((fract(bed+0.5)-0.39)/0.22,0.,1.);
    float sheet = valueNoise(vec3(ledge,2.,4.));
    return clamp(contrast,0.,1.)*(0.53*(0.5-sheet)-0.22*drift-0.20*cleft);
}

vec3 slateColor(vec3 q, float contrast, float layers){
    float drift, cleft;
    float bed = slateBed(q,layers,drift,cleft);

    // A change of tone across each split, with a broken pale edge.
    float sheet = valueNoise(vec3(floor(bed),2.,4.));
    float edge = 1.-smoothstep(0.,0.046,abs(fract(bed+0.5)-0.5));
    float split = edge*smoothstep(-0.12,0.16,cleft);
    float grain = fbm(vec3(8.*q.x,12.*q.y,10.*bed))-0.47;
    float dust = valueNoise(180.*q)-0.5;

    float tone = 0.22*(sheet-0.5) + 0.69*drift + 0.48*grain + 0.12*dust + 0.32*split;
    vec3 charcoal = vec3(0.017,0.023,0.034);
    vec3 ash = vec3(0.135,0.158,0.172);
    return mix(charcoal,ash,clamp(0.35+contrast*tone,0.,1.));
}
