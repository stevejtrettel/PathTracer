//----------------------------------------------------------------------------
// halfSpace: the region behind a plane with the given outward unit normal.
//
// It has an exact ray intersection, which matters for a floor: a marched step
// is the perpendicular distance, and that is tiny for a ray running nearly
// along the plane.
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


// Exact ray intersection, in world coordinates: the distance along ray to the
// plane, or maxDist if the ray is parallel to it or heading away.
float halfSpaceTrace(Ray ray, vec3 centre, vec3 normal){
    float dn = dot(ray.dir, normal);
    if(abs(dn) < 1.0e-9){ return maxDist; }     //parallel
    float t = -dot(ray.pos - centre, normal)/dn;
    if(t < 0.){ return maxDist; }
    return min(t, maxDist);
}
