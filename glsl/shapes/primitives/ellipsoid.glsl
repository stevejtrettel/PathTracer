//----------------------------------------------------------------------------
// ellipsoid: `radii` are the three semi-axes.
//
// Inigo Quilez's approximate ellipsoid. There is no closed form for the exact
// distance. This one is accurate near the surface and gets worse far away,
// badly so for a long thin ellipsoid, where a march could overstep. The
// bounding sphere is used far away and the estimate only near the surface.
//----------------------------------------------------------------------------


// p is in the ellipsoid's own coordinates, with the origin at the centre
float ellipsoidDistance(vec3 p, vec3 radii){
    float k0 = length(p/radii);
    float k1 = length(p/(radii*radii));
    return k0*(k0 - 1.0)/max(k1, 1.0e-7);
}


// the bounding sphere, with the largest semi-axis as its radius
float ellipsoidBound(vec3 p, vec3 radii){
    return length(p) - max(radii.x, max(radii.y, radii.z));
}
