// Regular icosahedron. The size is the circumradius.
float icosahedronDistance(vec3 p, float size){
    // Exchange y and z to keep the original orientation.
    return polyRegular(p.xzy, 5, true, size);
}

float icosahedronBound(vec3 p, float size){
    return length(p) - size;
}
