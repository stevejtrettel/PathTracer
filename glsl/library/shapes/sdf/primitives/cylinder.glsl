// A rounded rectangle revolved about y (Inigo Quilez).
// Rounding cuts into the rim and leaves the outside dimensions fixed.
float cylinderDistance(vec3 p, float radius, float halfHeight, float rounding){
    vec2 q = opRevolution(p, 0.0);
    vec2 core = vec2(radius, halfHeight) - rounding;
    return sdBox2D(q, core) - rounding;
}

// Cheap bound for glassware. Exact inside, conservative outside the rim.
float cylinderSlab(vec3 p, float radius, float halfHeight){
    return max(length(p.xz) - radius, abs(p.y) - halfHeight);
}
