// See docs/tiling-lantern.md. Use h = -p.z as height in hyperbolic half-space.
vec2 lanternNetPartData(vec3 p, int sides, float width){
    // For signed distance u to the hemisphere, normal = h sinh(u)
    // and scale = h cosh(u). On the hemisphere normal vanishes.
    float depth = -p.z;
    float normal = 0.5*(dot(p, p) - 1.0);
    float scale = length(vec2(depth, normal));

    // Drop the normal coordinate of the hyperboloid lift and renormalize.
    // Fold the foot into one triangle. Side a lies on a tile edge, B is a vertex.
    H2Triangle t = h2Triangle(sides, 3, 2);
    vec3 v = h2Fold(vec3(p.xy, normal + 1.0)/scale, t);

    // Hyperbolic Pythagoras gives h sinh(distance) from the two legs.
    // The dot product already gives the signed sinh of the in-plane edge distance.
    float wire = length(vec2(normal, scale*h2Dot(v, t.a)));
    float bead = length(vec2(normal, scale*sinh(h2PointDistance(v, t.B))));

    // width is sinh(wire radius). The smaller component selects the material.
    return vec2(wire, bead) - width*depth*vec2(1.0, 2.3);
}

float lanternNetDistance(vec3 p, int sides, float width){
    // Stop the wires inside the brass band before folding near the equator.
    float bound = max(p.z + 0.035, abs(length(p) - 1.0) + 2.6*width*p.z);
    if(bound > 0.002) return 0.8*bound;
    vec2 parts = lanternNetPartData(p, sides, width);
    // Union the tube and bead, clip to the band, then shorten the march step.
    return 0.72*max(bound, min(parts.x, parts.y));
}
