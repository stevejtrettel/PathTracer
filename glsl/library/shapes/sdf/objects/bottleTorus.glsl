// A ring-shaped decanter with a flared neck. The neck starts just
// above the ring, and the smooth union fills the gap.
float bottleTorusDistance(vec3 p, float outer, float inner, float height,
                          float base, float flare, float smoothing, float thickness){
    vec3 q = p - vec3(0.0, outer + inner + height, 0.0);
    float ring = torusDistance(p, outer, inner);
    float neck = coneDistance(q, 0.8*height, base, flare*base);
    float body = smin(ring, neck, smoothing);
    return smax(abs(body) - thickness, q.y - 1.7, thickness);
}

// Include both ends of the cone and the full bulge of the smooth union.
float bottleTorusBound(vec3 p, float outer, float inner, float height,
                       float base, float flare, float smoothing, float thickness){
    float extra = thickness + 0.25*smoothing;
    float radius = max(outer + inner, max(base, flare*base)) + extra;
    float halfHeight = outer + inner + 1.8*height + extra;
    return cylinderSlab(p, radius, halfHeight);
}
