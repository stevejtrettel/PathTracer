//----------------------------------------------------------------------------
// trefoil: a trefoil knot as a tube with a square section, `size` across.
//
// The usual construction of a (2,3) torus knot: go to cylindrical coordinates
// about y, move to the tube's centre circle of radius `ring`, and twist the
// cross-section by 1.5 times the angle around. The section comes back to
// itself only after two turns, which closes the curve as a trefoil. A second
// fold in steps of PI/2 makes the section square.
//----------------------------------------------------------------------------


//the returned distance is never more than this
const float TREFOIL_FAR = 100.0;


//2D box distance, for the square section
float trefoil_box2d(vec2 p, vec2 b){
    vec2 d = abs(p) - b;
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}


//2D rotation by a
vec2 trefoil_rot2d(vec2 q, float a){
    return q*cos(a) + q.yx*sin(a)*vec2(-1.0, 1.0);
}


//the knot at unit scale, about a centre circle of radius `ring`
float trefoil_tube(vec3 p, float ring){
    float dMin = TREFOIL_FAR;

    vec3  q = p;
    float a = atan(q.z, q.x);                     //angle about y
    q.xz = vec2(length(q.xz) - ring, q.y);        //to the tube's coordinates
    q.xz = trefoil_rot2d(q.xz, 1.5*a);            //the 3/2 twist, which makes the knot
    q.xz = trefoil_rot2d(q.xz, -PI*(floor(atan(q.z, q.x)/PI + 0.5)));
    q.x -= 1.0;

    float d = length(trefoil_box2d(q.xz, vec2(0.2))) - 0.05;
    if(d < dMin){ dMin = d; }
    return 0.4*dMin;
}


// p is in the knot's own coordinates: origin at the centre, axis y. The
// swizzle stands the knot up.
float trefoilDistance(vec3 p, float size){
    vec3 q = vec3(p.x, -p.z, p.y);
    q /= 0.18*size;
    return trefoil_tube(q, 2.5)*0.18*size;
}


// bounding sphere. The knot was measured to reach 0.677*size; 0.80 leaves a
// margin.
float trefoilBound(vec3 p, float size){
    return length(p) - 0.80*size;
}
