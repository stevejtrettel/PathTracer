//----------------------------------------------------------------------------
// doubleCone: an hourglass. Two cones meet at a point at the origin, each
// `height` tall and opening to `radius`. The whole is 2*height along y.
//
// Built by folding y and evaluating one cone. The fold is a reflection and
// the shape is symmetric, so this is exact.
//----------------------------------------------------------------------------


// p is in the hourglass's own coordinates: origin at the waist, axis y
float doubleConeDistance(vec3 p, float height, float radius){
    vec3 q = opSymY(p);                                              //fold to y >= 0
    return coneDistance(q - vec3(0.0, 0.5*height, 0.0), 0.5*height, 0.0, radius);
}


// the bounding sphere, through the rim at (radius, height)
float doubleConeBound(vec3 p, float height, float radius){
    return length(p) - length(vec2(radius, height));
}
