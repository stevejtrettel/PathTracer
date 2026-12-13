// Fourier approximations to triply periodic minimal surfaces.
// All repeat under translation by 2 pi along any axis.
// Conventions for the higher harmonics follow Karakoç, RegionTPMS,
// SoftwareX 16 (2021) 100835, Table 1.

float schwarzP(float x, float y, float z){
    return cos(x) + cos(y) + cos(z);
}

float schwarzD(float x, float y, float z){
    return sin(x)*sin(y)*sin(z) + sin(x)*cos(y)*cos(z)
         + cos(x)*sin(y)*cos(z) + cos(x)*cos(y)*sin(z);
}

float neovius(float x, float y, float z){
    return 3.0*(cos(x) + cos(y) + cos(z)) + 4.0*cos(x)*cos(y)*cos(z);
}

float iwp(float x, float y, float z){
    float pairs = cos(x)*cos(y) + cos(y)*cos(z) + cos(z)*cos(x);
    return 2.0*pairs - cos(2.0*x) - cos(2.0*y) - cos(2.0*z);
}

float fischerKochS(float x, float y, float z){
    return sin(x)*cos(y)*cos(2.0*z) + sin(y)*cos(z)*cos(2.0*x)
         + sin(z)*cos(x)*cos(2.0*y);
}

float lidinoid(float x, float y, float z){
    float a = cos(2.0*x);
    float b = cos(2.0*y);
    float c = cos(2.0*z);
    float waves = sin(x)*sin(2.0*y)*cos(z) + sin(y)*sin(2.0*z)*cos(x)
                + sin(z)*sin(2.0*x)*cos(y);
    return waves - (a*b + b*c + c*a) + 0.3;
}

float gyroid(float x, float y, float z){
    return sin(x)*cos(y) + sin(y)*cos(z) + sin(z)*cos(x);
}
