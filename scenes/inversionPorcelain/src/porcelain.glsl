// Use circular cross sections around the three axes. Set the tube
// radius after dividing out the orbit's magnification.
float laceDistance(vec3 p, float r2, float width){
    float scale;
    apollonianView(p, scale, r2);
    // Summing squared components gives squared Euclidean distance.
    float radial = sqrt(apollonianAxes(p*p));
    return 0.21*(radial/scale - width);
}

float laceBound(vec3 p){
    return length(p) - 6.0;
}
