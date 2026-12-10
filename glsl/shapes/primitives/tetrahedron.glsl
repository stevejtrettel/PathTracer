//----------------------------------------------------------------------------
// tetrahedron: a regular tetrahedron standing on a face.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
// The apex is at y = size and the base at y = -size/3: the inradius is a
// third of the circumradius.
//
// Built as the icosahedron is (primitives/icosahedron.glsl), but with
// half-spaces in place of slabs, since a tetrahedron has no opposite faces:
// dot(p, n) <= r for each of the four faces. Exact on the faces and too small
// near edges and vertices, so it never oversteps.
//----------------------------------------------------------------------------


// the four face normals: the base's points straight down, and the three
// sides' each rise by 1/3 (two faces of a regular tetrahedron have normals at
// cos = -1/3). Their horizontal parts have length sqrt(8)/3 = 0.9428090, in
// the xz directions (0.8660254, 0.5), (-0.8660254, 0.5) and (0, -1).
const vec3 TETRA_NORMALS[4] = vec3[4](
    vec3( 0.0,       -1.0,        0.0),
    vec3( 0.8164966,  0.3333333,  0.4714045),
    vec3(-0.8164966,  0.3333333,  0.4714045),
    vec3( 0.0,        0.3333333, -0.9428090)
);


// p is in the tetrahedron's own coordinates, with the origin at the centre
float tetrahedronDistance(vec3 p, float size){
    float d = dot(p, TETRA_NORMALS[0]);
    for(int i = 1; i < 4; i++){
        d = max(d, dot(p, TETRA_NORMALS[i]));
    }
    return d - size/3.0;       //the faces are at the inradius
}


// the circumscribed sphere: the vertices are on it
float tetrahedronBound(vec3 p, float size){
    return length(p) - size;
}
