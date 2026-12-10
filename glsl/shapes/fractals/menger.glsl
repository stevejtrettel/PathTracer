//----------------------------------------------------------------------------
// menger: the Menger sponge (Inigo Quilez's), `size` across.
//
// Start with a box. At each of seven scales, fold space into a 3x3x3 cell
// and remove a cross of three square tubes. The scale triples each time.
//----------------------------------------------------------------------------


//the box the iteration uses. It is not primitives/box.glsl: this one is too
//small outside the box, and the estimate is tuned to it.
float menger_box(vec3 p, vec3 b){
    vec3  d  = abs(p) - b;
    float mc = max(d.x, max(d.y, d.z));
    return min(mc, length(max(d, 0.0)));
}


// p is in the sponge's own coordinates, with the origin at the centre
float mengerDistance(vec3 p, float size){
    vec3  q = p/size;
    float d = menger_box(q, vec3(1.0));

    float s = 1.0;
    for(int m = 0; m < 7; m++){
        vec3 a = mod(q*s, 2.0) - 1.0;
        s *= 3.0;
        vec3 r = abs(1.0 - 3.0*abs(a));

        //the cross of three square tubes removed from this cell
        float da = max(r.x, r.y);
        float db = max(r.y, r.z);
        float dc = max(r.z, r.x);
        float c  = (min(da, min(db, dc)) - 1.0)/s;

        d = max(d, c);
    }
    return size*d;
}


// the sponge stays inside its box, whose corners are at sqrt(3) = 1.7321.
// 1.9 leaves a margin.
float mengerBound(vec3 p, float size){
    return length(p) - 1.9*size;
}
