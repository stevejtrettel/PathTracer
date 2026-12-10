//----------------------------------------------------------------------------
// apollonian: an Apollonian gasket (after evilryu and mla). It repeats a fold
// into cubes and a sphere inversion, and an outer inversion makes the
// space-filling result a bounded object. `r2` deforms it: about 0.9 to 1.3.
//
// Has an orbit trap for colouring: a material may read `orbitTrapData`
// (docs/shape-data.md).
//----------------------------------------------------------------------------


//the gasket: fold into cubes of side 2, invert in a sphere of radius² r2, and
//keep track of the scale. `orb` is the orbit trap: the min of |p| and |p|².
float apo_gasket(vec3 p, float r2, out vec4 orb){
    float scale = 1.0;
    orb = vec4(1000.0);
    for(int i = 0; i < 10; i++){
        p -= 2.0*round(0.5*p);
        float p2 = dot(p, p);
        orb = min(orb, vec4(abs(p), p2));
        float k = r2/p2;
        p     *= k;
        scale *= k;
    }
    float res = min(abs(p.z)+abs(p.x), min(abs(p.x)+abs(p.y), abs(p.y)+abs(p.z)));
    return res/scale;
}

//the outer inversion, which makes the space-filling gasket a bounded object
float apo_map(vec3 p, float r2, out vec4 orb){
    float s = 4.0/dot(p, p);
    p *= s;
    p += vec3(1.0);
    return 0.25 * apo_gasket(p, r2, orb) / s;
}


// p is in the gasket's own coordinates
float apollonianDistance(vec3 p, float r2){
    vec4 orb;
    return apo_map(p, r2, orb);
}

// the orbit trap at a point
vec4 apollonianOrbitTrapData(vec3 q, float r2){
    vec4 orb;
    apo_map(q, r2, orb);
    return orb;
}

// the outer inversion keeps the gasket near the origin
float apollonianBound(vec3 p){
    return length(p) - 6.0;
}
