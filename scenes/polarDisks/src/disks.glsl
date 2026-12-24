// In {4, 4, 5} the outer vertex has Klein coordinates (-h/a, 0, 0).
// Its polar plane cuts the sphere in a circle. Folding gives the
// nearest of all its copies without storing a list of disks.
float diskGap(vec3 p){
    vec3 symbol = vec3(4, 4, 5);
    CoxeterMirrors m = coxeterMirrors(symbol);
    vec4 x = coxeterChamber(p, symbol, 0, vec3(0));
    vec3 vertex = coxeterSeed(m, vec3(1, 0, 0));
    float side = hypPolarProduct(x, vertex);
    return hypToEuclidean(p, asinh(side));
}

float piercedDistance(vec3 p, float radius, float wall){
    float body = abs(length(p) - radius + 0.5*wall) - 0.5*wall;
    if(body > 0.0002) return body;
    vec2 d = vec2(body, diskGap(p)) + min(0.002, 0.12*(1. - radius));
    return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - min(0.002, 0.12*(1. - radius));
}

int piercedPartData(vec3 p, float radius, float wall){
    // Carry the blue glaze down each cut. Gild only the inner face.
    return int(length(p) < radius - wall + 0.000025);
}

// Follow the same polar planes through a recessed concentric layer.
// Leave clearance between the dielectric and the glazed cut walls.
float paneDistance(vec3 p, float radius, float wall, bool filled){
    if(!filled) return 2.;
    float depth = radius - length(p);
    float body = max(0.48*wall - depth, depth - 0.84*wall);
    if(body > 0.0002) return body;
    return max(body, 0.00012 - diskGap(p));
}

// Fold the ideal direction, not the finite-radius shell. At the outer
// vertex the three remaining mirrors have angles pi/4, pi/5 and pi/2.
// Normalize the null ray to have product 1 with the unit polar normal.
// The y = 0 mirror is opposite the square center, so its copies trace
// only square edges, leaving the internal triangle mirrors invisible.
float rodsDistance(vec3 p, float radius, float wall, bool filled, float line){
    if(!filled || line <= 0.) return 2.;
    float r = length(p);
    float height = r - (radius - 0.48*wall) - 0.00008;
    float cap = 0.0063;
    float bound = max(-height, height - 2.*cap);
    if(bound > 0.0002) return bound;
    // Clip raised rods at the pane footprint even above the unit sphere.
    float rim = -diskGap(p*((radius - 0.48*wall)/r));
    if(rim > 0.0002) return max(bound, rim);

    CoxeterMirrors m = coxeterMirrors(vec3(4, 4, 5));
    mat4 back;
    float parity;
    vec4 x = coxeterFold(vec4(p/r, 1.), m, true, back, parity);
    vec3 vertex = coxeterSeed(m, vec3(1, 0, 0));
    float scale = hypPolarProduct(x, vertex);
    if(parity < 0. || scale <= 0.) return max(bound, 0.0001);
    // The inverse fold rescales angular distances by the reciprocal
    // time component of the transformed null vector. Rest each round
    // rod on the glass, tapering its radius with the local tile size.
    float metric = r/(back*x).w;
    float wire = min(cap, metric*scale*line);
    float tube = length(vec2(metric*x.y, height - wire)) - wire;
    return max(rim, 0.8*tube);
}
