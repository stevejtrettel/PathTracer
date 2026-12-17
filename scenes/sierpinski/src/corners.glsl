// Keep a half-size copy at every vertex, leaving the center empty.
float cornersDistance(vec3 p, bool octahedron, int depth, float turn){
    PolyChamber m = polyChamber(octahedron ? 4 : 3);
    vec3 vertex = normalize(octahedron ? m.c : m.a);
    vec3 normal = normalize(octahedron ? m.a : m.c);

    // Stand the solid on a vertex.
    vec3 right = octahedron ? vec3(1, 0, 0) : vec3(0, 1, 0);
    p = mat3(right, vertex, cross(right, vertex)) * p;

    // The dual chamber exchanges the vertex and face mirrors, reversing the turn.
    mat3 twist = rot3AxisAngle(vertex, octahedron ? -turn : turn);
    float size = 1.0;
    for(int i = 0; i < depth; i++){
        p = polyFold(p, m.middle);
        p = twist * (2.0 * p - vertex);
        size *= 0.5;
    }

    // One face of the last copy gives the distance in the chamber.
    p = polyFold(p, m.middle);
    return size * dot(p - vertex, normal);
}

float cornersBound(vec3 p){
    return length(p) - 1.0;
}
