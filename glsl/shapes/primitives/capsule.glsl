//----------------------------------------------------------------------------
// capsule: the segment from a to b, thickened by `radius`. Exact: the distance
// to the segment, minus the radius.
//----------------------------------------------------------------------------


// p, a and b are in the capsule's own coordinates (Inigo Quilez's formula)
float capsuleDistance(vec3 p, vec3 a, vec3 b, float radius){
    vec3  pa = p - a;
    vec3  ba = b - a;
    float h  = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0);
    return length(pa - ba*h) - radius;
}
