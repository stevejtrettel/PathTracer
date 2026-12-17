// Dupin cyclides. All coordinates are affine.

// Forsyth normal form, with focal ellipse semiaxes a, b and foci ±c.
// Use a > c >= 0. The regular ring has c < mu < a.
// At c = 0 this is the torus with major radius a and tube radius mu.
//@default dupinCyclide.a 1.0
//@default dupinCyclide.c 0.32
//@default dupinCyclide.mu 0.52
float dupinCyclide(float x, float y, float z, float a, float c, float mu){
    float b2 = a*a - c*c;
    float s = x*x + y*y + z*z + b2 - mu*mu;
    float u = a*x - c*mu;
    return s*s - 4.0*(u*u + b2*y*y);
}

// Invert the torus centered at (-offset,0,0) in the unit sphere.
// Substitute p/|p|^2 in the torus equation and clear the denominator.
// The quartic term disappears when offset = ringRadius ± tubeRadius.
//@default invertedTorus.ringRadius 1.0
//@default invertedTorus.tubeRadius 0.375
//@default invertedTorus.offset 0.625
float invertedTorus(float x, float y, float z, float ringRadius, float tubeRadius, float offset){
    float s = x*x + y*y + z*z;
    float R2 = ringRadius*ringRadius;
    float h = 1.0 + 2.0*offset*x + (offset*offset + R2 - tubeRadius*tubeRadius)*s;
    float u = x + offset*s;
    return h*h - 4.0*R2*(u*u + y*y);
}
