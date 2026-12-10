//----------------------------------------------------------------------------
// ops: combine. Operators that act on a distance, or on two.
//
// A hard union is min() and a hard intersection is max(), so they need no
// operator. Here are the smooth versions, the shell, the offset and the
// extrusion.
//
// math/math.glsl also has smin and smax, with a different formula. Those are
// for the tracer. A shape should call the ones here.
//----------------------------------------------------------------------------


//smooth union: min(a,b) with a blend of radius k. At k = 0 it is the hard
//min; the max() in the divisor avoids 0/0 there.
float opSmoothUnion(float a, float b, float k){
    float h = max(k - abs(a - b), 0.0);
    float m = 0.25*h*h/max(k, 1e-8);
    return min(a, b) - m;
}


//smooth intersection: max(a,b) with a blend of radius k
float opSmoothIntersect(float a, float b, float k){
    return -opSmoothUnion(-a, -b, k);
}


//subtraction: A with B removed
float opSubtract(float a, float b){
    return max(a, -b);
}


//smooth subtraction: the same, with a blend of radius k
float opSmoothSubtract(float a, float b, float k){
    return opSmoothIntersect(a, -b, k);
}


//onion: keep a shell of half-width `thickness` around the surface. On a solid
//this hollows it out.
float opOnion(float d, float thickness){
    return abs(d) - thickness;
}


//round: move the surface outward by r, which rounds every convex edge
float opRound(float d, float r){
    return d - r;
}


//extrude a 2D distance (in x,y) along z, to a slab of half-height h. Inigo
//Quilez's formula, in the version with slightly rounded edges.
float opExtrusion(float sdf2d, float pz, float h){
    const float sf = 0.028;
    vec2 w = vec2(sdf2d, abs(pz) - h) + sf;
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - sf;
}
