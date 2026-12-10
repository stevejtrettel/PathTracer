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
