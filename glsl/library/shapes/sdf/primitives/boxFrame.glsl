//----------------------------------------------------------------------------
// boxFrame: the twelve edges of a box, as square struts. `halfSize` is the
// outside half-widths. Each square strut is 2 * halfThickness across.
//
// Inigo Quilez's formula, exact: the union of three bundles of struts, one
// along each axis.
//----------------------------------------------------------------------------


// p is in the frame's own coordinates, with the origin at the centre
float boxFrameDistance(vec3 p, vec3 halfSize, float halfThickness){
    vec3 d = abs(p) - halfSize;
    vec3 q = abs(d + halfThickness) - halfThickness;
    return min(min(
        length(max(vec3(d.x, q.y, q.z), 0.0)) + min(max(d.x, max(q.y, q.z)), 0.0),
        length(max(vec3(q.x, d.y, q.z), 0.0)) + min(max(q.x, max(d.y, q.z)), 0.0)),
        length(max(vec3(q.x, q.y, d.z), 0.0)) + min(max(q.x, max(q.y, d.z)), 0.0));
}
