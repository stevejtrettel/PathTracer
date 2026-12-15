// Apollonian inversion fractal after evilryu and mla.
// Wrap into [-1,1]³, then invert in the sphere of radius r.
// For colour, remember the closest approach to each coordinate
// plane and the smallest squared distance to the origin.
vec4 apollonianOrbit(inout vec3 p, inout float scale, float r2, float shift){
    vec4 trap = vec4(3.0);
    for(int i = 0; i < 10; i++){
        p = opRep(p + shift, vec3(2.0));
        trap = min(trap, vec4(abs(p), dot(p,p)));
        opInvert(p, scale, r2);
    }
    return trap;
}

// L1 distance to the union of the three coordinate axes.
float apollonianAxes(vec3 p){
    vec3 a = abs(p);
    return min(a.x + a.y, min(a.y + a.z, a.z + a.x));
}

float apollonianMap(vec3 p, float r2, out vec4 trap){
    // Place a corner of the periodic pattern at infinity.
    float scale = 1.0;
    opInvert(p, scale, 4.0);
    p += 1.0;

    trap = apollonianOrbit(p, scale, r2, 0.0);

    // Divide by the magnification to return to world units.
    // March a quarter step because this is only a local estimate.
    return 0.25 * apollonianAxes(p) / scale;
}

float apollonianDistance(vec3 p, float r2){
    vec4 trap;
    return apollonianMap(p, r2, trap);
}

vec4 apollonianOrbitTrapData(vec3 q, float r2){
    vec4 trap;
    apollonianMap(q, r2, trap);
    return trap;
}

float apollonianBound(vec3 p){
    return length(p) - 6.0;
}
