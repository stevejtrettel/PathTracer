// Exact ray intersection, in world coordinates: the nearest crossing in front
// of the ray, or maxDist. A ray that starts inside gets the far side, which a
// ray passing through glass needs.
float boxTrace(Ray ray, vec3 centre, vec3 halfSize){
    vec3  o   = ray.pos - centre;
    vec3  inv = 1.0/ray.dir;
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

// Pick the nearest face. Break ties in the same order as roomFaceData.
vec3 boxNormal(vec3 p, vec3 halfSize){
    vec3 d = abs(p) - halfSize;
    if(d.y >= d.x && d.y >= d.z) return vec3(0., sign(p.y), 0.);
    if(d.x >= d.z) return vec3(sign(p.x), 0., 0.);
    return vec3(0., 0., sign(p.z));
}
