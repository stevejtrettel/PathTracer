// Two views of a family of elliptic curves.

// Nadir's universal family over X15: t x^2 - x^3 - t y + (1 - t) x y + y^2,
// with the fiber coordinate t along z. The xy plane is compressed into a disk
// first, and t is cubed and damped so the interesting fibers spread out along
// the axis.
float ellipticFibration(float x, float y, float z){
    float lengthScale = 3.5;
    float r = sqrt(x*x + y*y);
    float su = exp(r/lengthScale);
    float sd = exp(-r/lengthScale);
    float scalingFactor = su*su + sd*sd - 2.0;
    float xs = x*scalingFactor;
    float ys = y*scalingFactor;
    float t = z*z*z/10.0;
    float x2 = xs*xs;
    float y2 = ys*ys;
    return t*x2 - x2*xs - t*ys + (1.0 - t)*xs*ys + y2;
}

// The same family on its double cover. The xy plane is lifted to the sphere
// by inverse stereographic projection, and tan() brings the whole fiber line
// into the visible range of z.
float elliptic(float x, float y, float z){
    float t = tan(z);
    float denom = x*x + y*y + 1.0;
    float X = 2.0*x/denom;
    float Y = 2.0*y/denom;
    float Z = (x*x + y*y - 1.0)/denom;
    float X2 = X*X;
    float Y2 = Y*Y;
    float Z2 = Z*Z;
    float X3 = X*X2;
    return -(t*X2*Z - X3 - t*Y*Z2 + (1.0 - t)*X*Y*Z + Y2*Z);
}
