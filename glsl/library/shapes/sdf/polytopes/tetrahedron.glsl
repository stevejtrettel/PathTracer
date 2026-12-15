// Regular tetrahedron. The size is the circumradius.
float tetrahedronDistance(vec3 p, float size){
    // Stand the tetrahedron on a face, with its apex on +y.
    vec2 n = normalize(vec2(sqrt(2.0), 1.0));
    p.yz = mat2(-n.x, -n.y, n.y, -n.x)*p.yz;
    return polyRegular(p, 3, false, size);
}

float tetrahedronBound(vec3 p, float size){
    return length(p) - size;
}
