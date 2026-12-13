// Regular dodecahedron. The size is the circumradius.
float dodecahedronDistance(vec3 p, float size){
    // Exchange y and z to keep the original orientation.
    return polyRegular(p.xzy, 5, false, size);
}

float dodecahedronBound(vec3 p, float size){
    return length(p) - size;
}
