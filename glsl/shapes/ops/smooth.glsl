//----------------------------------------------------------------------------
// ops: combine. Operators that act on a distance, or on two.
//
// A hard union is min() and a hard intersection is max(), so they need no
// operator. Smooth blends delegate to smin/smax in math/math.glsl so there
// is one smooth-min formula across the codebase.
//----------------------------------------------------------------------------


//smooth union: min(a,b) with a blend of radius k
float opSmoothUnion(float a, float b, float k){
    return smin(a, b, k);
}


//smooth intersection: max(a,b) with a blend of radius k
float opSmoothIntersect(float a, float b, float k){
    return smax(a, b, k);
}


//subtraction: A with B removed
float opSubtract(float a, float b){
    return max(a, -b);
}


//smooth subtraction: the same, with a blend of radius k
float opSmoothSubtract(float a, float b, float k){
    return smax(a, -b, k);
}


//onion: keep a shell of half-width `thickness` around the surface. On a solid
//this hollows it out.
float opOnion(float d, float thickness){
    return abs(d) - thickness;
}


//extrude a 2D distance (in x,y) along z, to a slab of half-height h. Inigo
//Quilez's formula, in the version with slightly rounded edges.
float opExtrusion(float sdf2d, float pz, float h){
    const float sf = 0.028;
    vec2 w = vec2(sdf2d, abs(pz) - h) + sf;
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - sf;
}
