//----------------------------------------------------------------------------
// octahedron: a regular octahedron.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
//
// Inigo Quilez's exact octahedron.
//----------------------------------------------------------------------------


// p is in the octahedron's own coordinates, with the origin at the centre.
// 0.57735027 = 1/sqrt(3).
float octahedronDistance(vec3 p, float size){
    vec3  a = abs(p);
    float m = a.x + a.y + a.z - size;

    vec3 q;
    if     (3.0*a.x < m){ q = a.xyz; }
    else if(3.0*a.y < m){ q = a.yzx; }
    else if(3.0*a.z < m){ q = a.zxy; }
    else                { return m*0.57735027; }

    float k = clamp(0.5*(q.z - q.y + size), 0.0, size);
    return length(vec3(q.x, q.y - size + k, q.z - k));
}


// the circumscribed sphere: the vertices are on it
float octahedronBound(vec3 p, float size){
    return length(p) - size;
}
