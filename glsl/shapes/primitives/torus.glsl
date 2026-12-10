//----------------------------------------------------------------------------
// torus: standing up, with its axis along z, so the ring lies in the xy
// plane. `ringRadius` is from the origin to the centre of the tube, and
// `tubeRadius` is the tube's own radius.
//----------------------------------------------------------------------------


// p is in the torus's own coordinates, with the origin at the centre of the
// ring. The swizzle stands the ring up: the textbook torus has axis y. Rotate
// the object to lay it flat.
float torusDistance(vec3 p, float ringRadius, float tubeRadius){
    vec3  s = vec3(p.x, p.z, -p.y);
    float h = length(s.xz);
    return length(vec2(h - ringRadius, s.y)) - tubeRadius;
}
