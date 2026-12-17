vec3 squarePoint(vec2 uv, float shift){
    // Align the translation axis with the diagonal from centre to vertex.
    vec3 u = h2TranslateX(h2Disk(uv), shift);
    u.xy = vec2(u.x - u.y, u.x + u.y)*inversesqrt(2.);
    return u;
}

// Only crossings of mirror a change squares. The other two mirrors
// subdivide a square, so triangle parity would change within a tile.
bool secondGlass(vec3 q, float shift, int valence){
    H2Triangle t = h2Triangle(4, valence, 2);
    float parity, crossings, radius;
    h2Fold(squarePoint(q.xz, shift), t, parity, crossings, radius);
    if(valence == 6) return mod(crossings, 2.) > 0.5;
    // Odd valence precludes a checkerboard. Alternate radial bands of
    // tile centres, measured in units of one centre-to-centre step.
    float stepLength = 2.*h2LineDistance(t.A, t.a);
    return mod(floor(radius/stepLength + 0.5), 2.) > 0.5;
}

// The disk lies in xz. The conformal scale turns a hyperbolic width
// into a local Euclidean width, including on the sloping tile crown.
float castTileDistance(vec3 p, float shift, float crown, float joint, int valence){
    float r = length(p.xz);
    float bound = max(r - 0.985, max(-p.y, p.y - 0.5*(0.13 + crown)));
    if(bound > 0.0001) return bound;
    H2Triangle t = h2Triangle(4, valence, 2);
    vec3 v = h2Fold(squarePoint(p.xz, shift), t);
    float scale = 0.5*(1. - r*r);
    // The four side normals are rotations of a by multiples of pi/2.
    // Smooth the two nearby sides where they meet at a corner.
    vec2 sides = asinh(v.z*t.a.z - v.xy*t.a.x);
    float blend = max(0., 0.075 - abs(sides.x - sides.y));
    float margin = min(sides.x, sides.y) - blend*blend/0.30 - joint;
    float wall = h2DiskStep(p.xz, -margin);
    float d = h2PointDistance(v, t.A);
    float top = p.y - scale*(0.13 + crown*(1. - d*d));
    float bevel = 0.082*scale;
    vec2 section = vec2(wall, max(top, -p.y)) + bevel;
    float panel = length(max(section, 0.)) + min(max(section.x, section.y), 0.) - bevel;
    return max(bound, 0.54*panel);
}
