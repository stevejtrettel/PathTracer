// The centers lie at distance 0.76 from the axis. At the highest
// twist each bead has hyperbolic radius below 0.22.
float orbitBound(vec3 p, float twist) {
    float y = length(p.yz);
    float outer = 1./sinh(1.0);
    float inner = 1./sinh(0.52);
    return max(length(vec2(p.x, y + outer)) - sqrt(1. + outer*outer),
               sqrt(1. + inner*inner) - length(vec2(p.x, y + inner)));
}

// Rotate in yz while translating in x. Opposite starting points
// trace the two orbits of the same screw motion.
void orbitDistance(vec3 p, float twist, out float honey, out float sea) {
    float bound = orbitBound(p, twist);
    if (bound > 0.0001) {
        honey = bound;
        sea = bound;
        return;
    }
    float rho = 0.76;
    float stepSize = 0.135;
    float a = cosh(rho), b = sinh(rho);
    // The diameter is 95% of the distance between consecutive centers.
    float radius = 0.475*acosh(a*a*cosh(stepSize) - b*b*cos(twist));
    float cr = cosh(radius), sr = sinh(radius);
    mat2 turn = mat2(cos(twist), sin(twist), -sin(twist), cos(twist));
    vec2 v = vec2(b, 0.);
    float e = 1.;
    honey = 10.;
    sea = 10.;
    for (int i = 0; i <= 40; ++i) {
        float s = 1./(0.5*a*(e + 1./e) + cr);
        vec3 c = s*vec3(0.5*a*(e - 1./e), v);
        vec3 other = c*vec3(-1., 1., -1.);
        vec3 opposite = vec3(1., -1., -1.);
        honey = min(honey, min(length(p - c), length(p - other)) - s*sr);
        sea = min(sea, min(length(p - c*opposite), length(p - other*opposite)) - s*sr);
        v = turn*v;
        e *= exp(stepSize);
    }
}
