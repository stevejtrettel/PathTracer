// One unit interval, magnified four times and centered at x = 0.
// At fixed q only the nearest numerator can minimize distance.
// Unreduced fractions give spheres contained in the reduced sphere
// at the same point of tangency, so they leave the union unchanged.
float fordDistance(vec3 p, int order, bool endpoints){
    float gap = 1e6;
    for(int i = (endpoints ? 1 : 2); i <= order; i++){
        float q = float(i);
        float n = clamp(round((p.x + 2.)*q*0.25), endpoints ? 0. : 1., endpoints ? q : q - 1.);
        float r = 2./(q*q);
        gap = min(gap, length(p - vec3(4.*n/q - 2., r, 0.)) - r);
    }
    return gap;
}
