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

// Invert once about the origin to put a corner of the periodic
// pattern at infinity. Return the trap and leave p in the final cell.
vec4 apollonianView(inout vec3 p, out float scale, float r2){
    scale = 1.0;
    opInvert(p, scale, 4.0);
    p += 1.0;
    return apollonianOrbit(p, scale, r2, 0.0);
}

// L1 distance to the union of the three coordinate axes.
float apollonianAxes(vec3 p){
    vec3 a = abs(p);
    return min(a.x + a.y, min(a.y + a.z, a.z + a.x));
}
