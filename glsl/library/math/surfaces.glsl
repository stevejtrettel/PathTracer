// Project a displacement onto the tangent plane of a regular conformal
// chart. The two tangents are perpendicular and have the same length,
// so the metric is |du|² times the identity.
vec2 conformalStep(vec3 delta, vec3 du, vec3 dv){
    return vec2(dot(delta,du), dot(delta,dv))/dot(du,du);
}

// Inverse stereographic projection to S³. The origin goes to (0,0,0,-1).
vec4 invStereo(vec3 p){
    float r2 = dot(p,p);
    return vec4(2.0*p, r2 - 1.0)/(1.0 + r2);
}

// Convert signed chord clearance on the unit sphere to a ray step.
// For |q-p| = t the chord is 2t / sqrt((1+|p|²)(1+|q|²)).
// Bound the second square root below by sqrt(1+|p|²) - t.
float stereoStep(vec3 p, float chord){
    float s = 1.0 + dot(p,p);
    return s*chord/(2.0 + sqrt(s)*abs(chord));
}

// Inverse stereographic projection of (x,y,z) onto the 3-sphere, in dual numbers
void invStereo(in vec4 x, in vec4 y, in vec4 z, out vec4 X, out vec4 Y, out vec4 Z, out vec4 W){
    vec4 denom = vec4(1.0, 0.0, 0.0, 0.0) + dSqr(x) + dSqr(y) + dSqr(z);
    vec4 wNum  = denom - vec4(2.0, 0.0, 0.0, 0.0);

    X = 2.*dDiv(x, denom);
    Y = 2.*dDiv(y, denom);
    Z = 2.*dDiv(z, denom);
    W = dDiv(wNum, denom);
}

// The same projection for second-order jets.
void invStereo(mat4 x, mat4 y, mat4 z, out mat4 X, out mat4 Y, out mat4 Z, out mat4 W){
    mat4 f = 2.*dInv(jet(1.) + dSqr(x) + dSqr(y) + dSqr(z));
    X = dMul(x,f);
    Y = dMul(y,f);
    Z = dMul(z,f);
    W = jet(1.) - f;
}
