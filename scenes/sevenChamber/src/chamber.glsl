// The central ball with the six half-size balls carved out of it.
float sphericalChamberDistance(vec3 p, float radius){
    vec3 a = abs(p);
    float h = max(a.x, max(a.y, a.z));
    return max(length(p) - radius, 0.5 - sqrt(max(0., dot(p, p) - h + 0.25)));
}
