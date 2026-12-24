// In the folded chamber the nearest edge runs along x, with its midpoint
// at the origin. Unfold its endpoints to test them against the ball.
vec2 ballNetParts(vec3 p, vec3 symbol, float cut, float edges, float vertices){
    CoxeterMirrors m = coxeterMirrors(symbol);
    // {6, 3, 3} has ideal cell centers, so center a hexagonal face instead.
    vec3 k = coxeterSeed(m, vec3(0, symbol.x == 6.0 ? 0 : 1, 1));
    vec3 center = k/(1.0 + sqrt(1.0 - dot(k, k)));
    // Aim the camera through a face using its normal after the boost.
    vec2 n = normalize(vec2(1, 0) + 2.0*center.y*center.yz/(1.0 - dot(center, center)));
    p.yz = mat2(n.y, -n.x, n.x, n.y)*p.yz;
    mat4 back;
    float parity;
    vec4 x = coxeterFold(coxeterPoint(p, 0, m, center), m, false, back, parity);

    float h = atanh(-m.slant.w/m.slant.x);
    vec4 v = vec4(-sinh(h), 0, 0, cosh(h));
    vec3 a = hypTranslate(hypProject(back*v), -center);
    vec3 b = hypTranslate(hypProject(back*vec4(-v.x, v.yzw)), -center);
    float vertex = hypDistance(hypProject(x), hypProject(v)) - vertices;
    float edge = asinh(length(x.yz)) - edges;

    if(length(a) > cut) vertex = max(vertex, h - vertices);
    if(max(length(a), length(b)) > cut){
        // Across the slant mirror another edge takes over.
        float mirror = asinh(coxeterSides(x, m).y);
        // The vertex balls cover the overlap of incident tubes.
        float clearance = asinh(0.5*sinh(vertices)) - edges;
        edge = max(edge, max(clearance, mirror - edges));
    }
    return vec2(edge, vertex);
}

float ballNetDistance(vec3 p, vec3 symbol, float cut, float edges, float vertices){
    // The outermost vertex must fit in full.
    float bound = tanh(atanh(cut) + 0.5*vertices);
    if(length(p) > 1.001) return length(p) - 1.0;
    vec2 d = ballNetParts(p*bound, symbol, cut, edges, vertices);
    return hypToEuclidean(p*bound, min(d.x, d.y))/bound;
}

int ballNetPartData(vec3 q, vec3 symbol, float cut, float edges, float vertices){
    float bound = tanh(atanh(cut) + 0.5*vertices);
    vec2 d = ballNetParts(q*bound, symbol, cut, edges, vertices);
    return d.y < d.x ? 1 : 0;
}
