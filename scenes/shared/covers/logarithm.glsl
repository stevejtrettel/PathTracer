// The sheet where exp(-ih) (z-a) conjugate(z+a) is positive real, with
// z = p.x - i p.z in the horizontal plane and h the scaled height.
// Measuring the angle to that ray discards the other half of the helicoid.
void spiralLogDistance(vec3 p, float a, float pitch, float width, out float rim, out float sheet){
    vec2 z = vec2(p.x, -p.z);
    float r = length(vec2(abs(z.x) - a, z.y));
    float hole = r - 0.255;
    if(r < 0.1){
        rim = sheet = 0.15 - r;
        return;
    }
    // Center the bridge (argument pi) at world height zero.
    float h = p.y/pitch + PI;
    vec2 v = vec2(dot(z, z) - a*a, 2.0*a*z.y);
    vec2 axis = vec2(cos(h), sin(h));
    float angle = abs(atan(dot(v, vec2(-axis.y, axis.x)), dot(v, axis)));
    float other = length(vec2(abs(z.x) + a, z.y));
    float slope = 2.0*a*pitch/(r*other);
    float normalScale = sqrt(1.0 + slope*slope);
    float mid = pitch*angle/normalScale;

    // A Cassini oval surrounds both holes. Round the intersection of
    // its vertical wall with the two horizontal cuts before gilding it.
    float edge = (length(v) - a*a - 0.41)/3.9;
    vec2 d = vec2(edge, abs(p.y) - 1.48) + 0.12;
    float outside = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.12;
    float boundary = max(-hole, outside);
    float wire = length(vec2(boundary, mid)) - 0.026;
    float slab = max(boundary, (pitch*angle - width)/normalScale);
    rim = 0.48*wire;
    sheet = 0.48*max(slab, -wire);
}
