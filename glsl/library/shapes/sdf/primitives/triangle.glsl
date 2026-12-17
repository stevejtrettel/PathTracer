// Equilateral prism along z. The three sides of the triangle are
// half a circumradius from the centre, with normals 120 degrees apart.
float triangleDistance(vec3 p, float radius, float halfDepth){
    float slant = dot(vec2(abs(p.x), p.y), vec2(sqrt(3.0), 1.0))*0.5;
    float triangle = max(slant, -p.y) - 0.5*radius;
    return max(triangle, abs(p.z) - halfDepth);
}
