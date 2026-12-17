// Distance estimate, orbit-trap data and bounding sphere for the Apollonian
// packing, built on apollonianView and apollonianAxes.
float apollonianDistance(vec3 p, float r2){
    float scale;
    apollonianView(p, scale, r2);
    // Divide by the magnification to return to world units.
    // March a quarter step because this is only a local estimate.
    return 0.25 * apollonianAxes(p) / scale;
}

vec4 apollonianOrbitTrapData(vec3 q, float r2){
    float scale;
    return apollonianView(q, scale, r2);
}

float apollonianBound(vec3 p){
    return length(p) - 6.0;
}
