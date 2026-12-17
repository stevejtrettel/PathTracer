// A point on the unit 2-sphere selects a great circle in the unit 3-sphere.
// Its tube has angular radius 'radius' in S³, in radians.

// Regard S³ as pairs of complex numbers (z,w). Use z times conjugate(w).
vec3 hopfFiber_map(vec4 p){
    vec2 z = p.xz;
    vec2 w = p.wy;
    vec2 product = 2.0*cMul(z, cConj(w));
    return vec3(product.x, dot(z,z) - dot(w,w), product.y);
}

float hopfFiberDistance(vec3 p, vec3 point, float radius){
    vec3 q = hopfFiber_map(invStereo(p));

    // The Hopf map doubles transverse distances on the unit spheres.
    float angle = atan(length(cross(q, point)), dot(q, point));
    float d = 0.5*angle - radius;

    // An angle d on the unit sphere subtends a chord of length 2 sin(d/2).
    return stereoStep(p, 2.0*sin(0.5*d));
}
