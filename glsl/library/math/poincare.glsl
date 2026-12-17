// Hyperbolic 3-space of curvature -1 in the open unit ball.
// Keep all lengths hyperbolic until the last step of a shape's distance.

float hypDistance(vec3 p, vec3 q){
    float scale = sqrt((1.0 - dot(p,p)) * (1.0 - dot(q,q)));
    return 2.0*asinh(length(p - q)/scale);
}

// A finite point on the upper sheet has Lorentz square -1.
// Its projection from (0,0,0,-1) gives the Poincaré ball.
vec4 hypLift(vec3 p){
    return vec4(2.0*p, 1.0 + dot(p,p))/(1.0 - dot(p,p));
}

vec3 hypProject(vec4 x){
    return x.xyz/(1.0 + x.w);
}

// In the plane of a and p, divide q by 1 + conjugate(a)*p.
// The cross product carries the imaginary part along the plane normal.
// Keep the squared modulus as a sum of squares near the pole.
vec3 hypQuotient(vec3 q, vec3 a, vec3 p){
    float real = 1.0 + dot(a,p);
    vec3 imaginary = cross(a,p);
    float norm2 = real*real + dot(imaginary,imaginary);
    return (real*q + cross(q,imaginary))/max(norm2, 1e-20);
}

// Move the origin to a in the ball.
vec3 hypTranslate(vec3 p, vec3 a){
    return hypQuotient(p + a, a, p);
}

// In upper half-space invert, translate by -a along the floor, then
// invert again. The quotient also works on the floor away from the pole.
vec3 hypHalfSpaceBend(vec3 p, vec2 a){
    return hypQuotient(p, -vec3(a,0), p);
}

// For a Klein pole v outside the ball, (v,1) is the normal to its
// polar plane. This product is sinh(signed distance) for a finite x.
// On an ideal ray it gives the scale used to project onto the plane.
float hypPolarProduct(vec4 x, vec3 v){
    return (dot(x.xyz,v) - x.w)/sqrt(dot(v,v) - 1.0);
}

// A plane is a unit spacelike normal (x,y,z,w), |xyz|² - w² = 1.
// Its foot is 'offset' units from the origin along the given direction.
// At zero offset this is an ordinary plane through the origin.
vec4 hypPlane(vec3 direction, float offset){
    return vec4(cosh(offset)*normalize(direction), sinh(offset));
}

// Dot the hyperboloid point (2p, 1 + |p|²)/(1 - |p|²) with the normal.
// The numerator alone also gives the reflection in ball coordinates.
float hypPlaneSide(vec3 p, vec4 plane){
    return 2.0*dot(p, plane.xyz) - (1.0 + dot(p,p))*plane.w;
}

float hypPlaneSinh(vec3 p, vec4 plane){
    return hypPlaneSide(p, plane)/(1.0 - dot(p,p));
}

float hypPlaneDistance(vec3 p, vec4 plane){
    return asinh(hypPlaneSinh(p, plane));
}

vec3 hypReflect(vec3 p, vec4 plane){
    float s = hypPlaneSide(p, plane);
    return (p - s*plane.xyz)/(1.0 - s*plane.w);
}

// Send a to the origin. The complete geodesic through a and b becomes
// a diameter, so its perpendicular coordinates give sinh of distance.
float hypGeodesicDistance(vec3 p, vec3 a, vec3 b){
    vec3 q = hypTranslate(p, -a);
    vec3 axis = normalize(hypTranslate(b, -a));
    return asinh(2.0*length(cross(q, axis))/(1.0 - dot(q,q)));
}

// For a finite segment check the two end planes before using the line.
// At an endpoint the far side of its plane faces away from the other end.
float hypSegmentDistance(vec3 p, vec3 a, vec3 b){
    vec3 q = hypTranslate(p, -a);
    vec3 axis = hypTranslate(b, -a);
    if(dot(q, axis) <= 0.0) return hypDistance(p, a);
    if(dot(hypTranslate(p, -b), hypTranslate(a, -b)) <= 0.0) return hypDistance(p, b);
    return asinh(2.0*length(cross(q, normalize(axis)))/(1.0 - dot(q,q)));
}

// For two distinct ideal endpoints move the observer to the origin.
// If the endpoints subtend 2a there, sinh(distance) = cot(a).
float hypIdealLineDistance(vec3 p, vec3 u, vec3 v){
    vec3 a = hypTranslate(u, -p);
    vec3 b = hypTranslate(v, -p);
    return asinh(length(a + b)/length(a - b));
}

// Two orthogonal mirrors give the normal coordinates of their common line.
float hypEdgeDistance(vec3 p, vec4 a, vec4 b){
    return asinh(length(vec2(hypPlaneSinh(p, a), hypPlaneSinh(p, b))));
}

// For mirrors meeting at angle alpha, a and b are the signed products
// with their unit normals (both inward or both outward). Resolve b along
// the direction perpendicular to the first normal.
float hypEdgeDistance(float a, float b, float alpha){
    float perpendicular = (b + a*cos(alpha))/sin(alpha);
    return asinh(length(vec2(a,perpendicular)));
}

// A horosphere centered at a point u on the ideal boundary. At depth zero
// it passes through the origin. Positive depth shrinks the horoball.
float hypHorosphereDistance(vec3 p, vec3 u, float depth){
    vec3 v = p - u;
    return log(dot(v,v)/(1.0 - dot(p,p))) + depth;
}

// The nearest point on the ball of hyperbolic radius |d| about p lies
// radially outward. Its Euclidean distance gives a safe ray step.
float hypToEuclidean(vec3 p, float d){
    float r = length(p);
    float t = tanh(0.5*abs(d));
    return sign(d)*(1.0 - r*r)*t/(1.0 + r*t);
}

// In upper half-space the nearest point of a hyperbolic sphere lies
// directly below p. Use the height before any bends or reflections.
float hypHalfSpaceStep(vec3 p, float d){
    return sign(d)*p.z*(1.0 - exp(-abs(d)));
}

// Model 0 is the ball, model 1 the upper half-space.
float hypStep(vec3 p, int model, float d){
    return model == 0 ? hypToEuclidean(p,d) : hypHalfSpaceStep(p,d);
}

// For a single plane we can measure the exact Euclidean gap directly,
// even at the ideal boundary. Its mirror sphere has center n.xyz/n.w
// and radius 1/abs(n.w). Rationalizing also covers planes through zero.
float hypPlaneGap(vec3 p, vec4 n){
    return hypPlaneSide(p, n)/(1.0 + length(n.xyz - n.w*p));
}
