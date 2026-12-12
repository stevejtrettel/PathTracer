//----------------------------------------------------------------------------
// Algebraic varieties
//
// A variety is written as an equation, in plain float GLSL (the formulas are
// in glsl/shapes/varieties/). The rest is derived:
//
//   1. the gradient    the generator writes code that computes the value and
//                      the gradient together, for each equation a scene uses
//   2. the distance    a first-order estimate of the distance to the zero set
//   3. the extent      an optional clip restricts the visible part of the variety
//   4. the thickness   a level set is infinitely thin. Left alone it is a
//                      sheet; thickened with .shell(), it has an inside.
//----------------------------------------------------------------------------


// Linearizing gives value / |gradient|. Dampen the step away from
// the surface and keep the denominator positive at critical points.
float estimateVarietyDistance(float value, float gradLength){
    float k = 1.0 - 1.0/(abs(value) + 1.0);
    float adjustedSpeed = gradLength + 5.0*k + 0.001;
    float dist = value/adjustedSpeed;
    return 0.4*dist;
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

// data.xyz is the gradient and data.w the value, both at the scaled point.
// `scale` is the variety's zoom. By the chain rule it multiplies the gradient,
// which keeps the distance in the object's own units.
float varietyDistance(vec4 data, float scale){
    return estimateVarietyDistance(data.w, length(data.xyz)*scale);
}
