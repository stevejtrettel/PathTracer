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
    return length(vec2(radial, z - height)) - width;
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

// Disk mirrors of (6, 4, 2). The third is the unit circle centered
// at (sqrt(2), 0), orthogonal to the boundary of the Poincare disk.
float chamberEdge(vec2 u){
    return max(max(-u.y, dot(u, vec2(-0.5, 0.866025404))),
               1. - length(u - vec2(sqrt(2.), 0.)));
}

float chamberGlassDistance(vec3 p, bool pair){
    float edge = max(chamberEdge(p.xy), length(p.xy) - 0.53);
    if(pair){
        // Inversion in the curved mirror maps the slanted ray to
        // a circle orthogonal to the disk, leaving the base fixed.
        float outer = 0.70710678 - length(p.xy - vec2(1.06066017, 0.61237244));
        float inner = length(p.xy - vec2(sqrt(2.), 0.)) - 1.;
        edge = min(edge, max(-p.y, max(length(p.xy) - 0.72, max(inner, outer)))) + 0.0003;
    }
    vec2 d = vec2(edge, abs(p.z) - 0.024) + 0.005;
    return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 0.005;
}

// Terminate each arc at the mirror through its centerline endpoint.
// Beyond the arc, measure distance to the endpoint to form a round cap.
float arcGap(vec3 v, vec2 interval, float radius, float z, float lift){
    float a = clamp(atan(v.y, v.x), interval.x, interval.y);
    vec3 foot = vec3(sinh(radius)*vec2(cos(a), sin(a)), cosh(radius));
    return length(vec2(h2PointDistance(v, foot), z - strandHeight(a, lift)));
}

vec2 sampleGaps(vec3 p, float overlap, bool pair){
    H2Triangle t = h2Triangle(6, 4, 2);
    float r = h2LineDistance(t.A, t.a);
    float radius = r + overlap;
    // Right triangle with adjacent leg r and hypotenuse radius.
    float a = acos(tanh(r)/tanh(radius));
    vec3 v = h2Disk(p.xy);
    float z = p.z/(0.5*(1. - dot(p.xy, p.xy)));
    return vec2(arcGap(v, vec2(pair ? 0. : a, PI/6.), radius, z, 0.088),
                arcGap(h2Reflect(v, t.a), vec2(0., pair ? PI/6. : a), radius, z, -0.088));
}

float sampleWireDistance(vec3 p, float width, float overlap, bool pair){
    float bound = length(p - vec3(0.45, 0.12, 0.)) - 0.26;
    if(bound > 0.0001) return bound;
    vec2 gaps = sampleGaps(p, overlap, pair);
    return 0.19*(1. - dot(p.xy, p.xy))*(min(gaps.x, gaps.y) - width);
}

int sampleWirePartData(vec3 p, float width, float overlap, bool pair){
    vec2 gaps = sampleGaps(p, overlap, pair);
    return int(gaps.y < gaps.x);
}
