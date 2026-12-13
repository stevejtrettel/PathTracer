// Discriminants in control space (x,y,z). These are the algebraic
// closures. See docs/varieties.md for the real critical values.

// A repeated root of t³ - 3xt + 2y. The edge runs along the z axis.
float cuspidalEdge(float x, float y, float z){
    return y*y - x*x*x;
}

// A repeated root of t⁴ - 2zt² + xt + y. Discriminant divided by 256.
float swallowtail(float x, float y, float z){
    float z2 = z*z;
    float x2 = x*x;
    float h = y - z2;
    return y*h*h + 0.125*z*x2*(z2 - 9.0*y) - (27.0/256.0)*x2*x2;
}

// Critical values of (u² - v² + 2zu, -2uv + 2zv), where u² + v² = z².
// Each nonzero z section is a deltoid scaled by z².
float ellipticUmbilic(float x, float y, float z){
    float r2 = x*x + y*y;
    float z2 = z*z;
    float z4 = z2*z2;
    return r2*r2 - 8.0*z2*x*(x*x - 3.0*y*y) + 18.0*z4*r2 - 27.0*z4*z4;
}

// Critical values of (u² + 2zv, v² + 2zu), where uv = z².
// At z = 0 the real map reaches only the nonnegative half-axes.
float hyperbolicUmbilic(float x, float y, float z){
    float xy = x*y;
    float z2 = z*z;
    float z4 = z2*z2;
    return xy*xy - 4.0*z2*(x*x*x + y*y*y) + 18.0*z4*xy - 27.0*z4*z4;
}
