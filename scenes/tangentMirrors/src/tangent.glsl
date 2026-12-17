// Wires along the circles where the plane z = 0 cuts six of the mirrors.
float tangentSection(vec3 p){
    float r = sqrt(0.5);
    float h = max(abs(p.x), abs(p.y));
    float d = abs(sqrt(max(0., dot(p.xy, p.xy) - 2.*h + 1.)) - r);
    return length(vec2(min(d, abs(abs(length(p.xy) - 1.) - r)), p.z)) - 0.009;
}

// Six centres at the coordinate unit vectors and their negatives.
// The inner and outer concentric mirrors touch all six.
float tangentContactsDistance(vec3 p){
    vec3 a = abs(p);
    float r = sqrt(0.5);
    float h = max(a.x, max(a.y, a.z));
    float l = min(a.x, min(a.y, a.z));
    float mid = a.x + a.y + a.z - h - l;
    vec3 v = vec3(h, mid, l);
    float ends = min(length(v - vec3(1. - r, 0, 0)), length(v - vec3(1. + r, 0, 0)));
    return min(tangentSection(p), min(ends, length(v - vec3(0.5, 0.5, 0))) - 0.054);
}

float tangentGlassDistance(vec3 p){
    float h = max(abs(p.x), max(abs(p.y), abs(p.z)));
    float r = sqrt(0.5);
    float d = abs(sqrt(max(0., dot(p, p) - 2.*h + 1.)) - r);
    float small = min(d, abs(length(p) - (1. - r))) - 0.004;
    float outer = abs(length(p) - (1. + r)) - 0.002;
    return max(min(small, outer), 0.0003 - tangentContactsDistance(p));
}
