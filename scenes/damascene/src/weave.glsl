// The mirrors through the center of a hexagon split its ring into
// twelve arcs. Each arc rises or falls once, returning to zero height
// at both mirrors before the next arc reverses the crossing order.
float strandHeight(float angle, float lift){
    // One signed sinusoid per neighbor, with a slightly wider crest.
    float wave = sin(6.*angle);
    return lift*wave*(1.38 - 0.38*wave*wave);
}

float strandGap(vec3 v, H2Triangle t, float radius, float width, float z, float lift){
    float radial = h2PointDistance(v, t.A) - radius;
    float height = strandHeight(atan(v.y, v.x + 1e-8), lift);
    vec2 d = abs(vec2(radial, z - height)) - vec2(width, 0.022);
    return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 0.012;
}

vec2 weaveGaps(vec3 p, float width, float overlap, out float crossing){
    H2Triangle t = h2Triangle(6, 4, 2);
    float parity, radius;
    vec3 v = h2Fold(h2Disk(p.xy), t, parity, crossing, radius);
    float ring = h2LineDistance(t.A, t.a) + overlap;
    float scale = 0.5*(1. - dot(p.xy, p.xy));
    float z = p.z/scale;
    // Across mirror a the labels exchange and the sign changes, so
    // the same physical strand continues at the same height.
    float lift = (1. - 2.*parity)*0.088;
    return scale*vec2(
        strandGap(v, t, ring, width, z, lift),
        strandGap(h2Reflect(v, t.a), t, ring, width, z, -lift)
    );
}

float weaveDistance(vec3 p, float width, float overlap){
    float r = length(p.xy);
    float scale = 0.5*max(0., 1. - r*r);
    float bound = max(r - 0.994, 0.97*(abs(p.z) - (width + 0.088)*scale));
    if(bound > 0.00005) return bound;
    float crossing;
    vec2 gap = weaveGaps(p, width, overlap, crossing);
    // Allow for the slope of the lift and shrinking disk scale.
    return max(bound, 0.38*min(gap.x, gap.y));
}

int weavePartData(vec3 q, float width, float overlap){
    float crossing;
    vec2 gap = weaveGaps(q, width, overlap, crossing);
    return int(mod(crossing + float(gap.y < gap.x), 2.));
}
