//----------------------------------------------------------------------------
// box: an axis-aligned box. `halfSize` is its half-widths.
//----------------------------------------------------------------------------


// p is in the box's own coordinates, with the origin at the centre. Exact
// inside and out, so it also serves as a bounding box.
float boxDistance(vec3 p, vec3 halfSize){
    vec3 q = abs(p) - halfSize;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}
