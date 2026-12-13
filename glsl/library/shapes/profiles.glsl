// Plane profiles for revolutions, extrusions and sweeps.
// Closed shapes are negative inside. For an open curve, subtract a radius
// to give it thickness and round off the ends.

float sdCircle2D(vec2 p, float radius){
    return length(p) - radius;
}

// halfSize includes the rounded corners.
float sdBox2D(vec2 p, vec2 halfSize, float rounding){
    vec2 d = abs(p) - halfSize + rounding;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rounding;
}

float sdBox2D(vec2 p, vec2 halfSize){
    return sdBox2D(p, halfSize, 0.0);
}

float sdSegment2D(vec2 p, vec2 a, vec2 b){
    vec2 edge = b - a;
    float len2 = dot(edge, edge);
    if(len2 == 0.0) return length(p - a);
    float t = clamp(dot(p - a, edge)/len2, 0.0, 1.0);
    return length(p - a - t*edge);
}

// From -halfAngle to +halfAngle about the origin, in radians (0 to PI).
float sdArc2D(vec2 p, float radius, float halfAngle){
    vec2 tip = vec2(cos(halfAngle), sin(halfAngle));
    if(p.x >= length(p)*tip.x) return abs(sdCircle2D(p, radius));
    return length(vec2(p.x, abs(p.y)) - radius*tip);
}

// Either winding. Inside, all three edges see p on the same side.
float sdTriangle2D(vec2 p, vec2 a, vec2 b, vec2 c){
    float ab = sdSegment2D(p, a, b);
    float bc = sdSegment2D(p, b, c);
    float ca = sdSegment2D(p, c, a);
    float d = min(ab, min(bc, ca));

    float x = determinant(mat2(b - a, p - a));
    float y = determinant(mat2(c - b, p - b));
    float z = determinant(mat2(a - c, p - c));
    bool inside = min(x, min(y, z)) > 0.0 || max(x, max(y, z)) < 0.0;
    return inside ? -d : d;
}

// Regular polygon, at least three sides. Radius goes out to the vertices.
// Fold the nearest side onto the vertical one facing +x.
float sdPolygon2D(vec2 p, int sides, float radius){
    float angle = PI/float(sides);
    vec2 q = opRadialZ(vec3(p, 0.0), float(sides)).xy;
    q.x -= radius*cos(angle);
    q.y = max(abs(q.y) - radius*sin(angle), 0.0);
    return q.x < 0.0 ? q.x : length(q);
}
