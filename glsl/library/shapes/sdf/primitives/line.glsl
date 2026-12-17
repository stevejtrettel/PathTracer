// A tube about an infinite line. For a unit direction, subtracting
// the projection along the line leaves the perpendicular displacement.
float lineDistance(vec3 p, vec3 point, vec3 dir, float radius){
    vec3 d = p - point;
    return length(d - dot(d, dir)*dir) - radius;
}
