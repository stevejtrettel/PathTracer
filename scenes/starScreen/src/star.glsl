// Join the valley on mirror c to the tip C. Reflecting this line
// gives a star whose tips meet those of the neighbouring stars.
float starStripe(vec2 uv, int points, float valley){
    H2Triangle t = h2Triangle(points, 4, 2);
    vec3 p = h2Fold(h2Disk(uv), t);
    float angle = PI/float(points);
    vec3 v = h2Disk(valley*vec2(cos(angle), sin(angle)));
    vec3 line = h2Line(v, t.C);
    return h2LineDistance(p, line);
}

float starBound(vec3 p, int points, float valley, float width){
    return max(length(p.xy) - 0.988, abs(p.z) - 0.027);
}

float starDistance(vec3 p, int points, float valley, float width){
    float bound = starBound(p, points, valley, width);
    if(bound > 0.005) return bound;
    float d = starStripe(p.xy, points, valley) - width;
    return max(h2DiskStep(p.xy, d), bound);
}

float starTrimData(vec3 q, int points, float valley, float width){
    return starStripe(q.xy, points, valley)/width;
}
