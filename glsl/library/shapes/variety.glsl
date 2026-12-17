// Algebraic varieties. A variety is an equation in plain float GLSL, with the
// formulas in glsl/library/shapes/varieties/. For each equation a scene uses,
// the generator writes code that returns the gradient and the value together.
// From these come a first-order distance estimate, an optional clip to the
// visible part, and a shell. A level set is infinitely thin, so left alone it
// is a sheet. Thickened with .shell() it has an inside.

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
