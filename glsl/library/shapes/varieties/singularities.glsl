// Affine examples of isolated singularities and singular curves.
// IMAGINARY, Herwig Hauser classics and related surfaces
// https://www.imaginary.org/gallery/herwig-hauser-classic

//y^2 = x^2 z^2 + x^3, implemented with x and y swapped
float kolibriVar(float x, float y, float z){
    float y2 = y*y;
    return x*x - y2*z*z - y2*y;
}

float whitneyUmbrella(float x, float y, float z){
    return x*x - z*z*y;
}

//x^2 + y^2 + z^3 - z^2
float dingdongVar(float x, float y, float z){
    float z2 = z*z;
    return x*x + y*y + z2*z - z2;
}

//(x^2 + y^2)^3 - x^2 y^2 (z^2 + 1)
float eistuteVar(float x, float y, float z){
    float x2 = x*x;
    float y2 = y*y;
    float t = x2 + y2;
    return t*t*t - x2*y2*(z*z + 1.0);
}
