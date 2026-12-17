// A truncated cone about y (Inigo Quilez). In a meridian section,
// the nearest boundary is on a horizontal cap or on the sloping side.
float coneDistance(vec3 p, float halfHeight, float radiusLow, float radiusHigh){
    vec2 q = opRevolution(p, 0.0);
    float capRadius = q.y < 0.0 ? radiusLow : radiusHigh;
    vec2 cap = vec2(max(q.x - capRadius, 0.0), abs(q.y) - halfHeight);

    // Project onto the segment from the top rim to the bottom rim.
    vec2 fromTop = q - vec2(radiusHigh, halfHeight);
    vec2 edge = vec2(radiusLow - radiusHigh, -2.0*halfHeight);
    float t = clamp(dot(fromTop, edge)/dot(edge, edge), 0.0, 1.0);
    vec2 side = fromTop - t*edge;

    float d = sqrt(min(dot(cap, cap), dot(side, side)));
    return cap.y < 0.0 && side.x < 0.0 ? -d : d;
}
