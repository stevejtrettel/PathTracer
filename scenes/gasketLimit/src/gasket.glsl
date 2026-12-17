// The mirror meets each cube face at π/5. Use the original inversion
// of squared radius 3 and limit the step near its pole.
float limitGasketDistance(vec3 p, float width){
    const float mirror2 = 6.0 - 2.0*sqrt(5.0);
    float depth = cubicCavityDepth(p, mirror2, 3.0, 48, 0.1*width);
    return min(0.25*length(p), 0.4*(depth - width));
}
