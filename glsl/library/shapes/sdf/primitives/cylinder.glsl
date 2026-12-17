// Revolve a rounded rectangle about y. The rim rounding cuts inward,
// preserving the outer radius and height.
float cylinderDistance(vec3 p, float radius, float halfHeight, float rounding){
    return sdBox2D(opRevolution(p, 0.0), vec2(radius, halfHeight), rounding);
}

// Cheap bound for glassware. Exact inside, conservative outside the rim.
float cylinderSlab(vec3 p, float radius, float halfHeight){
    return max(length(p.xz) - radius, abs(p.y) - halfHeight);
}
