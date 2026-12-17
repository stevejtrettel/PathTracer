// Wythoff construction for the finite reflection groups [n,3], n = 3,4,5.
// A single seed in a triangular chamber determines the entire polyhedron.
// Its three weights are proportional to its distances from the mirrors.

// The reflected seed is the other end of an edge. In our chamber we
// only see the half from the seed to the mirror.
float polyhedron_edge(vec3 p, vec3 seed, vec3 normal){
    vec3 v = p - seed;
    return length(v - min(0.0, dot(v, normal))*normal);
}

vec3 polyParts(vec3 p, int group, vec3 weights, float size){
    PolyChamber m = polyChamber(group);
    p = polyFold(p, m.middle);
    vec3 seed = size*normalize(weights.x*m.a + weights.y*m.b + weights.z*m.c);

    // Support planes through the seed. The chamber rays point towards
    // face centers (or give redundant supports through edges or vertices).
    vec3 v = p - seed;
    float face = max(dot(v, normalize(m.a)), max(v.z, dot(v, normalize(m.c))));

    // A mirror through the seed creates no edge.
    float vertex = length(v);
    float edge = vertex;
    if(weights.x > 0.0) edge = min(edge, polyhedron_edge(p, seed, vec3(1,0,0)));
    if(weights.y > 0.0) edge = min(edge, polyhedron_edge(p, seed, m.middle));
    if(weights.z > 0.0) edge = min(edge, polyhedron_edge(p, seed, vec3(0,1,0)));
    return vec3(face, edge, vertex);
}

// parts = (include solid, edge radius, vertex radius). Zero disables a part.
vec3 polyDistances(vec3 p, int group, vec3 weights, float size, vec3 parts){
    vec3 d = polyParts(p, group, weights, size);
    float farAway = length(p) + size;
    return vec3(parts.x > 0.0 ? d.x : farAway,
                parts.y > 0.0 ? d.y - parts.y : farAway,
                parts.z > 0.0 ? d.z - parts.z : farAway);
}

float reflectionPolyhedronDistance(vec3 p, int group, vec3 weights, float size, vec3 parts){
    vec3 d = polyDistances(p, group, weights, size, parts);
    return polyMinimum(d);
}

int reflectionPolyhedronPartData(vec3 q, int group, vec3 weights, float size, vec3 parts){
    vec3 d = polyDistances(q, group, weights, size, parts);
    return polyPart(d);
}

float reflectionPolyhedronBound(vec3 p, float size, vec3 parts){
    return length(p) - (size + max(parts.y, parts.z));
}
