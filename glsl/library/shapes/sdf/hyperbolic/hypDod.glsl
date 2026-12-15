//----------------------------------------------------------------------------
// hypDod: the right-angled dodecahedron of H^3, in the ball (Poincaré) model.
//
// In the ball model a hyperbolic plane is a Euclidean sphere that meets the
// unit sphere at right angles. So the solid is the unit ball with twelve such
// spheres removed, one for each face.
//
// A face sphere at distance d with radius r meets the unit sphere at right
// angles when d^2 = r^2 + 1. For the right-angled dodecahedron, c = 2/phi
// gives r = sqrt(c) and d = sqrt(c + 1). So there is no size parameter.
//
// The faces point in the icosahedron's vertex directions, (0, ±1, ±phi)
// cycled over the coordinate axes.
//
// `rCent` removes a sphere from the middle, leaving a shell. At rCent <= 0
// the solid is whole.
//----------------------------------------------------------------------------


// All twelve mirror spheres have the same radius. In the positive
// octant the nearest centre lies along one of three icosahedral axes.
float hypDodDistance(vec3 p, float rCent){
    const float phi = (1.0 + sqrt(5.0))/2.0;
    const float radius = sqrt(2.0/phi);
    const vec3 c = sqrt(1.0 + radius*radius)*normalize(vec3(0, 1, phi));
    p = abs(p);
    float nearest = min(length(p - c), min(length(p - c.zxy), length(p - c.yzx)));
    float dist = max(length(p) - 1.0, radius - nearest);
    if(rCent > 0.0) dist = smax(dist, rCent - length(p), 0.1);
    return dist;
}

float hypDodBound(vec3 p, float rCent){
    return length(p) - 1.0;
}
