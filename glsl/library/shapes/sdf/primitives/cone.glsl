//----------------------------------------------------------------------------
// cone: a truncated cone standing on the y axis. `halfHeight` is the half-height,
// `radiusLow` the radius at the bottom and `radiusHigh` at the top. Equal
// radii give a cylinder, and a zero top radius gives a pointed cone.
//
// Inigo Quilez's exact capped cone. The pint glass and the bottle are built
// on it.
//----------------------------------------------------------------------------


// p is in the cone's own coordinates: origin at the middle of the axis, axis y
float coneDistance(vec3 p, float halfHeight, float radiusLow, float radiusHigh){
    vec2 q  = vec2(length(p.xz), p.y);
    vec2 k1 = vec2(radiusHigh, halfHeight);
    vec2 k2 = vec2(radiusHigh - radiusLow, 2.0*halfHeight);
    vec2 ca = vec2(q.x - min(q.x, (q.y < 0.0) ? radiusLow : radiusHigh), abs(q.y) - halfHeight);
    vec2 cb = q - k1 + k2*clamp(dot(k1 - q, k2)/dot(k2, k2), 0.0, 1.0);
    float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
    return s*sqrt(min(dot(ca, ca), dot(cb, cb)));
}
