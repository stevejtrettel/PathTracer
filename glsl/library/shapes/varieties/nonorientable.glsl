// Algebraic models of the Klein bottle, Möbius bands and projective plane.

//Ian Stewart's Klein bottle (order the inputs y, x, z to lay it on its side):
//  (r2 + 2y - 1)((r2 - 2y - 1)^2 - 8z^2) + 16xz(r2 - 2y - 1)
float kleinBottleVariety(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float r2 = x2 + y2 + z2;
    float term1 = r2 + 2.0*y - 1.0;
    float term2 = r2 - 2.0*y - 1.0;
    return term1*(term2*term2 - 8.0*z2) + 16.0*x*z*term2;
}

//https://www.imaginary.org/sites/default/files/moebiusband.pdf
//@default mobiusStripVariety.a 0.02
//@default mobiusStripVariety.b 0.6
float mobiusStripVariety(float x, float y, float z, float a, float b){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float t2 = x2 + y2;
    float term1 = (a - b)*(x*(t2 - z2 + 1.0) - 2.0*y*z);
    float term2 = (2.0*a + 2.0*b + a*b)*t2;
    float term3 = (a + b)*(t2 + z2 + 1.0);
    float term4 = 2.0*(a - b)*(y*z - x);
    float side1 = term1 - term2;
    float side2 = term3 + term4;
    return -side1*side1 + t2*side2*side2;
}

//the 3-twist band, same source
//@default mobiusStrip3TwistVariety.a 0.01
//@default mobiusStrip3TwistVariety.b 0.33
float mobiusStrip3TwistVariety(float x, float y, float z, float a, float b){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float t2 = x2 + y2;
    float t4 = t2*t2;
    float comp1 = 3.0*x2*y - y2*y;
    float comp2 = x2*x - 3.0*x*y2;
    float term1 = -2.0*(a + b)*t4 + (a - b)*(comp1*(t2 - z2 + 1.0) - 2.0*comp2*z);
    float term2 = (a + b)*t2*(t2 + z2 + 1.0) - 2.0*(a - b)*(comp1 - z*comp2) - 2.0*a*b*t2;
    return -term1*term1 + t2*term2*term2;
}

// IMAGINARY, Herwig Hauser classics and related surfaces
// https://www.imaginary.org/gallery/herwig-hauser-classic

//https://www-sop.inria.fr/galaad/surface/steiner/index.html
float crossCapVar(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    float term1 = x2/0.5 + y2;
    float term2 = x2 + y2 + z2;
    return term1*term2 - 2.0*z*(x2 + y2);
}

//Steiner's Roman surface: x^2 y^2 + y^2 z^2 + z^2 x^2 - xyz
float romanSurfaceVar(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    return x2*y2 + y2*z2 + z2*x2 - x*y*z;
}
