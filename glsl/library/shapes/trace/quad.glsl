// A parallelogram centered at center with half-edges u and v.
// The cross products recover its two coordinates even for skew edges.
bool quadContains(vec3 q, vec3 u, vec3 v, vec3 area){
    float a = dot(cross(q, v), area);
    float b = dot(cross(u, q), area);
    return max(abs(a), abs(b)) <= dot(area, area);
}

float quadTrace(Ray ray, vec3 center, vec3 u, vec3 v){
    vec3 area = cross(u, v);
    float facing = dot(ray.dir, area);
    if(facing == 0.) return maxDist;
    vec3 origin = ray.pos - center;
    float t = -dot(origin, area)/facing;
    if(t < 0. || t >= maxDist) return maxDist;
    return quadContains(origin + t*ray.dir, u, v, area) ? t : maxDist;
}

vec3 quadNormal(vec3 p, vec3 u, vec3 v){
    return normalize(cross(u, v));
}
