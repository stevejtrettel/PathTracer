//----------------------------------------------------------------------------
// bottleTorus: a torus for the base and a cone for the neck, joined smoothly
// and hollowed to a glass wall.
//----------------------------------------------------------------------------


// p is in the bottle's own coordinates, with the origin at the centre of the torus
float bottleTorusDistance(vec3 p, float outer, float inner, float height,
                          float base, float flare, float smoothing, float thickness){
    vec3  conePos = p - vec3(0.0, outer + inner + height, 0.0);
    float torusD  = torusDistance(p, outer, inner);
    float neck    = coneDistance(conePos, 0.8*height, base, flare*base);
    float solid   = opSmoothUnion(torusD, neck, smoothing);
    float shell   = opOnion(solid, thickness);          //hollow it to a wall
    float top     = conePos.y - 1.7;                         //cut the neck open
    return opSmoothIntersect(shell, top, thickness);
}


// a bounding cylinder over the ring and the neck
float bottleTorusBound(vec3 p, float outer, float inner, float height, float thickness){
    return cylinderSlab(p, outer + inner + thickness + 0.3,
                           outer + inner + height + 2.5 + thickness);
}
