// Classical minimal surfaces. These equations describe the zero level.
// Keep the hyperbolic functions within float range with a finite clip.

// Unit waist, axis z. Scale the shape by a for waist radius a.
float catenoid(float x, float y, float z){
    float r = cosh(z);
    return x*x + y*y - r*r;
}

// A full turn rises by 2 pi. The axis belongs to the surface.
float helicoid(float x, float y, float z){
    return x*sin(z) - y*cos(z);
}

// Doubly periodic extension of z = log(cos(x)/cos(y)).
// The implicit form includes the vertical lines where both cosines vanish.
float scherkFirst(float x, float y, float z){
    return exp(z)*cos(y) - cos(x);
}

// Singly periodic along z.
float scherkSecond(float x, float y, float z){
    return sin(z) - sinh(x)*sinh(y);
}

// Enneper's degree-nine equation. Its gradient vanishes on x = ±y, z = 0.
// For rendering the sheet use lib.enneper instead.
float enneper(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float z3 = z2*z;
    float term1 = 0.5*(y2 - x2) + 2.0/9.0*z3 + 2.0/3.0*z;
    float term2 = 0.25*(y2 - x2) - 0.25*z*(x2 + y2 + 8.0/9.0*z2) + 2.0/9.0*z;
    return -term1*term1*term1 + 6.0*z*term2*term2;
}
