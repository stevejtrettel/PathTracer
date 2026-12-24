// Lift the upper half-plane into the hyperboloid model.
// Return the edge distance, tile parity and radial distance of the tile center.
vec3 wallTile(vec2 u, float size) {
    u /= size;
    u.y = max(u.y, 0.01);
    vec3 p = vec3(2.*u.x, dot(u, u) - 1., dot(u, u) + 1.)/(2.*u.y);
    H2Triangle t = h2Triangle(5, 4, 2);
    float parity, crossings, radius;
    vec3 v = h2Fold(p, t, parity, crossings, radius);
    return vec3(h2LineDistance(v, t.a), mod(crossings, 2.), radius);
}

float azureDistance(vec3 p, float size) {
    float bound = max(abs(p.z) - 0.036, 0.023 - p.y);
    if (bound > 0.0001) return bound;
    float edge = wallTile(p.xy, size).x;
    float lip = p.y*(1. - exp(-max(0., edge - 0.012)));
    return max(bound, 0.67*(p.z - 0.006 - min(0.03, lip)));
}

vec3 azureGlaze(vec3 q, float size) {
    vec3 t = wallTile(q.xy, size);
    if (t.x < 0.012) return vec3(0.17, 0.14, 0.11);
    vec3 blue = mix(vec3(0.006, 0.034, 0.109), vec3(0.028, 0.26, 0.34),
        0.5 + 0.5*cos(4.2*t.z));
    vec3 tile = t.y > 0.5 ? vec3(0.8, 0.73, 0.56) : blue;
    return tile*(0.78 + 0.36*fbm(8.*q));
}
