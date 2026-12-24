// Distance to a circular tube with two straight sides.
float linkDistance(vec3 p, float halfSpan, float radius, float thickness){
    // Both semicircles meet the straight sides at x = ±halfSpan.
    float x = max(abs(p.x) - halfSpan, 0.0);
    float radial = length(vec2(x, p.y)) - radius;
    return length(vec2(radial, p.z)) - thickness;
}
