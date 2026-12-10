//----------------------------------------------------------------------------
// cylinder: a capped cylinder standing on the y axis. `radius` across,
// `height` the half-height, `rounded` the rounding of the rim (0 for sharp).
//
// When rounded > 0, the rounding is taken out of the radius but added to the
// height. So the true half-extents are (radius, height + rounded). For a true
// half-height h, pass height = h - rounded.
//
// There are two functions:
//   cylinderDistance   the exact rounded cylinder (Inigo Quilez's). This is
//                      the shape.
//   cylinderSlab       max(radial, axial). Exact inside, and too small
//                      outside the rim, so it never oversteps. It is cheaper,
//                      and the glassware uses it for bounds.
//----------------------------------------------------------------------------


// p is in the cylinder's own coordinates: origin at the centre, axis y. A
// rounded 2D box, spun about the axis.
float cylinderDistance(vec3 p, float radius, float height, float rounded){
    vec2 q = vec2(length(p.xz), p.y);
    vec2 b = vec2(radius - rounded, height);

    vec2  w = abs(q) - b;
    float g = max(w.x, w.y);
    float l = length(max(w, 0.0));
    return ((g > 0.0) ? l : g) - rounded;
}


// the cheap form, for bounds: the intersection of the radial and axial slabs
float cylinderSlab(vec3 p, float radius, float height){
    float r = length(p.xz) - radius;
    float h = abs(p.y) - height;
    return max(r, h);
}
