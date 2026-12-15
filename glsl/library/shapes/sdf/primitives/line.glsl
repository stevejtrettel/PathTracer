//----------------------------------------------------------------------------
// line: an endless straight line thickened to `radius`.
//
// `point` is any point on the line and `dir` its direction. dir must have
// unit length; it is not normalized here, to save a square root at every
// march step.
//
// The line is unbounded and has no bound. Clip it, or use it inside something
// that is clipped.
//----------------------------------------------------------------------------


// p is in the line's own coordinates
float lineDistance(vec3 p, vec3 point, vec3 dir, float radius){
    vec3 d = p - point;
    return length(d - dot(d, dir)*dir) - radius;
}
