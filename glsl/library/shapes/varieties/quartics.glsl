//-------------------------------------------------
// Kummer's quartic: 16 nodes when muSqr > 1, and smooth surfaces of genus 3
// below 1 (try 0.7). From the published form (algVariety-reference.md).
//-------------------------------------------------

//https://en.wikipedia.org/wiki/Kummer_surface
//@default kummer.muSqr 1.5
float kummer(float x, float y, float z, float w, float muSqr){
    float lambda = (3.0*muSqr - 1.0)/(3.0 - muSqr);
    float s2 = sqrt(2.0);
    float p = z - w + x*s2;
    float q = z - w - x*s2;
    float r = z + w + y*s2;
    float s = z + w - y*s2;
    float fmu = x*x + y*y + z*z - muSqr*w*w;
    return fmu*fmu - lambda*p*q*r*s;
}

//z^2 x^2 + (z^2 + 1) y^2 = 5(z^4 + z^2)
float riemannTwoBranch(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    return z2*x2 + (z2 + 1.0)*y2 - 5.0*(z2*z2 + z2);
}

// IMAGINARY, Herwig Hauser classics and related surfaces
// https://www.imaginary.org/gallery/herwig-hauser-classic

//x^2 - x^3 + y^2 + y^4 + z^3 - z^4
float visavisVar(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    return x2 - x2*x + y2 + y2*y2 + z2*z - z2*z2;
}

float irisVar(float x, float y, float z){
    float z2 = z*z;
    return x*x*y - y*y*z + z2*z2;
}
