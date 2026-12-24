// Each interval splits at the mediant of its endpoints.
// Outside a child disk, its outer arch is nearer than its descendants.
float archesDistance(vec3 p, int levels) {
    float bound = max(abs(p.z) - 0.04, max(-p.y, length(p.xy) - 2.04));
    if (bound > 0.0001) return bound;
    // Store each endpoint as (numerator, denominator).
    vec2 a = vec2(0., 1.), b = vec2(1., 1.);
    float d = 10.;
    for (int i = 0; i < 192; ++i) {
        if (i >= levels) break;
        float left = 4.*a.x/a.y - 2.;
        float right = 4.*b.x/b.y - 2.;
        float r = (right - left)*0.5;
        float tube = 0.020*pow(r, 0.81);
        vec2 v = vec2(p.x - left - r, p.y);
        float gap = length(v) - r;
        d = min(d, length(vec2(gap, p.z)) - tube);
        if (r < 0.00025 || gap >= 0. || i + 1 >= levels) break;
        vec2 m = a + b;
        // The other child can be closer across a shared endpoint.
        float split = 4.*m.x/m.y - 2.;
        float end = p.x < split ? right : left;
        float other = 0.5*abs(split - end);
        float side = length(vec2(p.x - 0.5*(split + end), p.y)) - other;
        d = min(d, length(vec2(side, p.z)) - 0.020*pow(other, 0.81));
        if (p.x < split) b = m;
        else a = m;
    }
    return max(bound, d);
}
