//----------------------------------------------------------------------------
// box: an axis-aligned box. `halfSize` is its half-widths.
//----------------------------------------------------------------------------


// p is in the box's own coordinates, with the origin at the centre. Exact
// inside and out, so it also serves as a bounding box.
float boxDistance(vec3 p, vec3 halfSize){
    vec3 q = abs(p) - halfSize;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}


// Exact ray intersection, in world coordinates: the nearest crossing in front
// of the ray, or maxDist. A ray that starts inside gets the far side, which a
// ray passing through glass needs.
float boxTrace(Vector tv, vec3 centre, vec3 halfSize){
    vec3  o   = tv.pos - centre;
    vec3  inv = 1.0/tv.dir;
    vec3  t1  = (-halfSize - o)*inv;
    vec3  t2  = ( halfSize - o)*inv;
    vec3  lo  = min(t1, t2);
    vec3  hi  = max(t1, t2);
    float tN  = max(lo.x, max(lo.y, lo.z));
    float tF  = min(hi.x, min(hi.y, hi.z));
    if(tN > tF || tF < 0.){ return maxDist; }   // miss, or behind the ray
    float t = (tN > 0.) ? tN : tF;               // from outside, the entry; from inside, the exit
    return min(t, maxDist);
}
