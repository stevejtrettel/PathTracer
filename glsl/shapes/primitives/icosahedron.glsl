//----------------------------------------------------------------------------
// icosahedron: a regular icosahedron.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
// The inradius is size/1.2584086.
//
// A polyhedron as an intersection of slabs: for each face normal n the solid
// has |dot(p, n)| <= r, so the max over the normals, minus r, estimates the
// distance. It is exact on the faces and too small near edges and vertices,
// so it never oversteps.
//
// Ten normals cover the twenty faces, since |dot| takes a normal and its
// opposite together. They are the dodecahedron's vertex directions, because
// the two solids are dual.
//----------------------------------------------------------------------------


// the ten normals: the four cube diagonals (1,1,1)/sqrt(3), and (0, 1, phi^2)
// cycled over the three axes, normalized. phi = 1.6180340,
// phi^2 = 2.6180340 and |(0, 1, phi^2)| = 2.8025171.
const vec3 ICOSA_NORMALS[10] = vec3[10](
    vec3( 0.5773503,  0.5773503,  0.5773503),
    vec3(-0.5773503,  0.5773503,  0.5773503),
    vec3( 0.5773503, -0.5773503,  0.5773503),
    vec3( 0.5773503,  0.5773503, -0.5773503),
    vec3( 0.0,        0.3568221,  0.9341724),
    vec3( 0.0,       -0.3568221,  0.9341724),
    vec3( 0.9341724,  0.0,        0.3568221),
    vec3(-0.9341724,  0.0,        0.3568221),
    vec3( 0.3568221,  0.9341724,  0.0),
    vec3(-0.3568221,  0.9341724,  0.0)
);


// p is in the icosahedron's own coordinates, with the origin at the centre
float icosahedronDistance(vec3 p, float size){
    float r = size/1.2584086;      //the inradius, where the faces are
    vec3  q = p/r;
    float d = 0.0;
    for(int i = 0; i < 10; i++){
        d = max(d, abs(dot(q, ICOSA_NORMALS[i])));
    }
    return (d - 1.0)*r;
}


// the circumscribed sphere: the vertices are on it
float icosahedronBound(vec3 p, float size){
    return length(p) - size;
}
