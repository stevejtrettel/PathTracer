// Equilateral prism centered on the origin, extending along z.
// Radius is the distance from the centroid to any of the three vertices.
// The distance from the centroid to each edge is half that radius.
float triangleDistance(vec3 p, float radius, float halfDepth){
    vec3 q = abs(p);
    return max(q.z - halfDepth, max(q.x*0.86602 + p.y*0.5, -p.y) - radius*0.5);
}
