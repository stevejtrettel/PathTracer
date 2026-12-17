//----------------------------------------------------------------------------
// Algebraic varieties
//
// A variety is written as an equation, in plain float GLSL (the formulas are
// in glsl/library/shapes/varieties/). The rest is derived:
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


// The formula returns the gradient in xyz and the value in w.
float varietyDistance(vec4 data){
    return estimateVarietyDistance(data.w, length(data.xyz));
}


// Set the walls using d ≈ value / |gradient|, before damping the march
// step. Multiply both sides by |gradient| to avoid dividing near a zero.
float varietyShell(vec4 data, float inward, float outward){
    float gradLength = length(data.xyz);
    float speed = max(gradLength, 0.001);
    float wall = max(data.w - outward*speed, -data.w - inward*speed);
    return estimateVarietyDistance(wall, gradLength);
}
