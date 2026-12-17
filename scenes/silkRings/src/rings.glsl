// A shallow circular panel. The weave is painted on its face.
float ringsDistance(vec3 p, float overlap, float width){
    return sdBox2D(vec2(length(p.xy), p.z), vec2(0.984, 0.028), 0.014);
}

// In one triangle we see only two circles, centred on neighbouring tiles.
vec3 ringsWeaveData(vec3 q, float overlap, float width){
    H2Triangle t = h2Triangle(6, 4, 2);
    float parity, crossings, radius;
    vec3 p = h2Fold(h2Disk(q.xy), t, parity, crossings, radius);
    vec3 neighbour = h2Reflect(t.A, t.a);
    float r = h2LineDistance(t.A, t.a) + overlap;
    float here = abs(h2PointDistance(p, t.A) - r);
    float there = abs(h2PointDistance(p, neighbour) - r);

    // Across a the circles trade names and parity flips, so the same
    // ribbon stays on top. Across b it flips again for the next crossing.
    bool localOnTop = parity == 0.0;
    float upper = localOnTop ? here : there;
    float lower = localOnTop ? there : here;
    if(min(upper, lower) > width) return vec3(-1, 0, 0);

    bool onTop = upper <= width;
    float ribbon = mod(crossings + float(onTop != localOnTop), 2.0);
    float shade = onTop ? 1.0 : smoothstep(width, 2.0*width, upper);
    return vec3(ribbon, (onTop ? upper : lower)/width, shade);
}

vec3 silkColor(vec3 weave){
    if(weave.x < 0.0) return vec3(0.012, 0.021, 0.036);
    vec3 red = vec3(0.84, 0.083, 0.035);
    vec3 jade = vec3(0.012, 0.47, 0.43);
    vec3 color = mix(red, jade, weave.x);
    return color*(1.0 - 0.5*weave.y*weave.y)*mix(0.17, 1.0, weave.z);
}
