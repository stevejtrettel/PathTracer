//----------------------------------------------------------------------------
// dodecahedron: a regular dodecahedron.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
// The inradius is size/1.2584086.
//
// Built as the icosahedron is (primitives/icosahedron.glsl): the intersection
// of the slabs |dot(p, n)| <= r over the face normals. Six normals cover the
// twelve faces. They are the icosahedron's vertex directions, because the two
// solids are dual.
//----------------------------------------------------------------------------


// the six normals: (0, phi, 1) cycled over the three axes, normalized.
// phi = 1.6180340 and |(0, phi, 1)| = 1.9021130.
const vec3 DODECA_NORMALS[6] = vec3[6](
    vec3( 0.0,        0.8506508,  0.5257311),
    vec3( 0.0,       -0.8506508,  0.5257311),
    vec3( 0.5257311,  0.0,        0.8506508),
    vec3(-0.5257311,  0.0,        0.8506508),
    vec3( 0.8506508,  0.5257311,  0.0),
    vec3(-0.8506508,  0.5257311,  0.0)
);


// p is in the dodecahedron's own coordinates, with the origin at the centre
float dodecahedronDistance(vec3 p, float size){
    float r = size/1.2584086;      //the inradius, where the faces are
    vec3  q = p/r;
    float d = 0.0;
    for(int i = 0; i < 6; i++){
        d = max(d, abs(dot(q, DODECA_NORMALS[i])));
    }
    return (d - 1.0)*r;
}


// the circumscribed sphere: the vertices are on it
float dodecahedronBound(vec3 p, float size){
    return length(p) - size;
}
