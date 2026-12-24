// Inversion at the north pole maps the unit sphere to z = -1.
// Fold the plane into parallel families of lines 60 degrees apart.
vec2 laceGaps(vec3 p, float period) {
    vec3 q = p - vec3(0., 0., 1.);
    float r = max(length(q), 0.0001);
    vec3 u = 2.*q/(r*r);
    vec2 v = u.xy/period + vec2(0., 0.22);
    vec3 lines = vec3(v.y, 0.8660254*v.x - 0.5*v.y, 0.8660254*v.x + 0.5*v.y);
    lines = abs(lines - round(lines))*period;
    float wire = length(vec2(min(lines.x, min(lines.y, lines.z)), u.z + 1.)) - 0.022*period;
    // Two offset rectangular grids make a triangular array of pearls.
    vec2 cell = vec2(1.15470054, 2.);
    vec2 a = v - cell*round(v/cell);
    vec2 b = abs(a) - 0.5*cell;
    float bead = length(vec2(min(length(a), length(b))*period, u.z + 1.)) - 0.069*period;
    vec2 d = vec2(wire, bead);
    return d*r*r/(2. + abs(d)*r);
}

float laceDistance(vec3 p, float period) {
    float bound = max(abs(length(p) - 1.) - 0.135, 0.008 - length(p - vec3(0., 0., 1.)));
    if (bound > 0.001) return bound;
    vec2 d = laceGaps(p, period);
    return max(bound, min(d.x, d.y));
}

int lacePartData(vec3 p, float period) {
    vec2 d = laceGaps(p, period);
    return int(d.y < d.x);
}
