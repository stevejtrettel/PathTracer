// Regular hyperbolic polyhedra with the same chambers as their Euclidean
// counterparts. The dual exchanges the vertex and the face directions.
// Inradius is hyperbolic. A negative value selects the ideal limit.
vec3 hypPolyParts(vec3 p, int group, int dual, float inradius, vec3 parts){
    PolyChamber m = polyChamber(group);
    p = polyFold(p, m.middle);
    vec3 axis = normalize(dual == 0 ? m.a : m.c);
    vec3 normal = normalize(dual == 0 ? m.c : m.a);

    // In the Klein ball the face is a flat plane at tanh(inradius).
    // Its intersection with the vertex ray reaches the boundary at 1.
    float limit = dot(axis, normal);
    bool ideal = inradius < 0.0;
    float h = ideal ? atanh(limit) : inradius;
    vec3 d = vec3(1e6);
    if(parts.x > 0.0) d.x = hypPlaneDistance(p, hypPlane(normal, h));
    if(parts.y == 0.0 && parts.z == 0.0) return d;

    // The adjacent vertex is the reflection across x=0 (dual: y=0).
    vec3 other = axis;
    if(dual == 0) other.x *= -1.0;
    else          other.y *= -1.0;

    if(ideal){
        if(parts.y > 0.0) d.y = hypIdealLineDistance(p, axis, other) - parts.y;
    } else {
        // Convert the Klein radius to a Poincaré radius.
        // Keep finite vertices inside the ball if k rounds to one.
        float k = tanh(h)/limit;
        float r = k/(1.0 + sqrt(max(1e-7, 1.0 - k*k)));
        if(parts.y > 0.0) d.y = hypSegmentDistance(p, r*axis, r*other) - parts.y;
        if(parts.z > 0.0) d.z = hypDistance(p, r*axis) - parts.z;
    }
    return d;
}

float hypPolyhedronDistance(vec3 p, int group, int dual, float inradius, vec3 parts, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    vec3 d = hypPolyParts(p, group, dual, inradius, parts);
    return max(cut, hypToEuclidean(p, polyMinimum(d)));
}

int hypPolyhedronPartData(vec3 q, int group, int dual, float inradius, vec3 parts){
    return polyPart(hypPolyParts(q, group, dual, inradius, parts));
}

float hypPolyhedronBound(vec3 p, float cutRadius){
    return length(p) - cutRadius;
}
