// Like roomTrace, take the far crossing, even for an outside camera.
// Reflect the axes so the ray travels in the positive octant.
float coveTrace(Ray ray, vec3 centre, vec3 halfSize, float radius){
    vec3 o = ray.pos - centre;
    o = mix(o, -o, lessThan(ray.dir, vec3(0.)));
    vec3 d = abs(ray.dir);
    // For a parallel ray either reflection works. Put it on the near
    // side so even a ray lying on a face has a positive far distance.
    o = mix(o, -abs(o), equal(d, vec3(0.)));
    vec3 divisor = max(d, vec3(1e-20));
    vec3 near = (-halfSize - o)/divisor;
    vec3 far = (halfSize - o)/divisor;
    float lo = max(0., max(near.x, max(near.y, near.z)));
    float hi = min(far.x, min(far.y, far.z));
    if(hi < lo) return maxDist;

    // A flat wall ends at the outer box. Only the fillets need more work.
    vec3 inner = halfSize - radius;
    vec3 p = o + hi*d;
    bvec3 outside = greaterThan(abs(p), inner);
    if(dot(vec3(outside), vec3(1.)) <= 1. || radius == 0.) return min(hi, maxDist);

    // Walk backwards through the six planes of the inner box. Between
    // crossings the closest feature is fixed. Its squared distance is
    // quadratic in t, using just the axes outside the inner box.
    vec3 enter = (-inner - o)/divisor;
    vec3 leave = ( inner - o)/divisor;
    for(int i = 0; i < 7; i++){
        bvec3 above = lessThan(leave, vec3(hi));
        bvec3 below = greaterThanEqual(enter, vec3(hi));
        vec3 next = mix(enter, leave, above);
        next = mix(next, vec3(lo), below);
        float end = max(lo, max(next.x, max(next.y, next.z)));
        // Solve |r - s*v|² = radius² for the first backward step s.
        vec3 side = vec3(above) - vec3(below);
        vec3 v = abs(side)*d;
        vec3 r = abs(side)*(o + hi*d) - side*inner;
        float a = dot(v,v);
        float b = dot(r,v);
        float c = dot(r,r) - radius*radius;
        if(c <= 0.) return min(hi, maxDist);
        if(b <= 0.) break; // already moving away from the convex box
        float disc = b*b - a*c;
        if(disc >= 0.){
            float t = hi - c/(b + sqrt(disc));
            if(t >= end) return min(t, maxDist);
        }
        if(end <= lo) break;
        hi = end;
    }
    return maxDist;
}

// The inward normal points to the closest point of the inner box.
vec3 coveNormal(vec3 p, vec3 halfSize, float radius){
    if(radius == 0.) return -boxNormal(p, halfSize);
    vec3 inner = halfSize - radius;
    return normalize(clamp(p, -inner, inner) - p);
}
