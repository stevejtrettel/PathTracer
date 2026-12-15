// Standalone formula with a free parameter. The classic tangle cube has c = 11.8.
float tangle(float x, float y, float z, float c){
    float x2 = x*x;
    float y2 = y*y;
    float z2 = z*z;
    return x2*x2 - 5.0*x2 + y2*y2 - 5.0*y2 + z2*z2 - 5.0*z2 + c;
}
