// Hyperbolic 3-space of curvature -1 in the open unit ball.
// Keep all lengths hyperbolic until the last step of a shape's distance.

float hypDistance(vec3 p, vec3 q){
    float scale = sqrt((1.0 - dot(p,p)) * (1.0 - dot(q,q)));
    return 2.0*asinh(length(p - q)/scale);
}

// Move the origin to a. The inverse uses -a.
vec3 hypTranslate(vec3 p, vec3 a){
    float aa = dot(a,a), pp = dot(p,p), ap = dot(a,p);
    return ((1.0 + 2.0*ap + pp)*a + (1.0 - aa)*p)/(1.0 + 2.0*ap + aa*pp);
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

// A horosphere centred at a point u on the ideal boundary. At depth zero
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

// For a single plane we can measure the exact Euclidean gap directly,
// even at the ideal boundary. Its mirror sphere has centre n.xyz/n.w
// and radius 1/abs(n.w). Rationalizing also covers planes through zero.
float hypPlaneGap(vec3 p, vec4 n){
    return hypPlaneSide(p, n)/(1.0 + length(n.xyz - n.w*p));
}
