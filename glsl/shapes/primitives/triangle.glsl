//----------------------------------------------------------------------------
// triangle: a prism with an equilateral triangle as its cross-section,
// `side` across and `thickness` deep along z. The shape of a glass prism for
// splitting light.
//----------------------------------------------------------------------------


// p is in the prism's own coordinates, with the origin at the centroid. The
// triangle is in the xy plane. 0.86602 = cos(30°).
float triangleDistance(vec3 p, float side, float thickness){
    vec3 q = abs(p);
    return max(q.z - thickness, max(q.x*0.86602 + p.y*0.5, -p.y) - side*0.5);
}
