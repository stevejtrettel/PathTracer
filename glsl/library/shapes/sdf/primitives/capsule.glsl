// Thicken the segment from a to b by radius (Inigo Quilez).
// When the endpoints meet, the capsule is a ball.
float capsuleDistance(vec3 p, vec3 a, vec3 b, float radius){
    vec3 edge = b - a;
    float len2 = dot(edge, edge);
    if(len2 == 0.0) return length(p - a) - radius;
    float t = clamp(dot(p - a, edge)/len2, 0.0, 1.0);
    return length(p - a - t*edge) - radius;
}
