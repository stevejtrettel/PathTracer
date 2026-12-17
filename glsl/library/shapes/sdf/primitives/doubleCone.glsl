// Reflect the lower half of the hourglass into the upper cone.
// Its tip is at the origin and its rim is at y = halfHeight.
float doubleConeDistance(vec3 p, float halfHeight, float radius){
    float midpoint = 0.5*halfHeight;
    vec3 q = vec3(p.x, abs(p.y) - midpoint, p.z);
    return coneDistance(q, midpoint, 0.0, radius);
}

// The bounding sphere passes through the rim.
float doubleConeBound(vec3 p, float halfHeight, float radius){
    return length(p) - length(vec2(radius, halfHeight));
}
