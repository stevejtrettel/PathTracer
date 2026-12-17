// A trefoil knot as a tube with a square section, scaled by size.
//
// The usual construction of a (2,3) torus knot: go to cylindrical coordinates
// about y, move to the tube's center circle of radius ring, and twist the
// cross-section by 1.5 times the angle around. The section comes back to
// itself only after two turns, which closes the curve as a trefoil. Folding
// by PI selects the nearer of two opposite square profiles.

// The returned distance is never more than this.
const float TREFOIL_FAR = 100.0;

// Rotate q by the angle a.
vec2 trefoil_rot2d(vec2 q, float a){
    return q*cos(a) + q.yx*sin(a)*vec2(-1.0, 1.0);
}

// The knot at unit scale, about a center circle of radius ring.
float trefoil_tube(vec3 p, float ring){
    float dMin = TREFOIL_FAR;

    vec3 q = p;
    // The angle about y.
    float a = atan(q.z, q.x);
    // Move to the tube's coordinates.
    q.xz = vec2(length(q.xz) - ring, q.y);
    // The 3/2 twist, which makes the knot.
    q.xz = trefoil_rot2d(q.xz, 1.5*a);
    q.xz = trefoil_rot2d(q.xz, -PI*(floor(atan(q.z, q.x)/PI + 0.5)));
    q.x -= 1.0;

    float d = abs(sdBox2D(q.xz, vec2(0.2))) - 0.05;
    if(d < dMin){
        dMin = d;
    }
    return 0.4*dMin;
}

// p is in the knot's own coordinates: origin at the center, axis y.
// The swizzle stands the knot up.
float trefoilDistance(vec3 p, float size){
    vec3 q = vec3(p.x, -p.z, p.y);
    q /= 0.18*size;
    return trefoil_tube(q, 2.5)*0.18*size;
}

// A bounding sphere. The knot reaches 0.677*size, and 0.80 leaves a margin.
float trefoilBound(vec3 p, float size){
    return length(p) - 0.80*size;
}
