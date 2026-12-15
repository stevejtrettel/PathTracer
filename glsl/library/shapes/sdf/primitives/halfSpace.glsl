//----------------------------------------------------------------------------
// halfSpace: the region behind a plane with the given outward unit normal.
//
// Use this distance field to clip or combine shapes. For a standalone floor,
// trace.halfSpace computes the exact crossing even at grazing angles, where
// the perpendicular distance would give very short march steps.
//
// Do not use this to replace a floor written inside a fractal's own distance
// estimate, as min(p.z - h, dFractal). There the floor hides the fractal
// below it. As a separate object it does not, and rays fall into the endless
// detail underneath.
//----------------------------------------------------------------------------


// p is in the plane's own coordinates, with the origin on the plane. Negative
// in the solid half behind it and positive in the open half it faces.
float halfSpaceDistance(vec3 p, vec3 normal){
    return dot(p, normal);
}
