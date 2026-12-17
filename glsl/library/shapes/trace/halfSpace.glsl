// Exact ray intersection, in world coordinates: the distance along ray to the
// plane, or maxDist if the ray is parallel to it or heading away.
float halfSpaceTrace(Ray ray, vec3 center, vec3 normal){
    float dn = dot(ray.dir, normal);
    if(abs(dn) < 1.0e-9){ return maxDist; }     // Parallel.
    float t = -dot(ray.pos - center, normal)/dn;
    if(t < 0.){ return maxDist; }
    return min(t, maxDist);
}

vec3 halfSpaceNormal(vec3 p, vec3 normal){
    return normalize(normal);
}
