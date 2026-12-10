//----------------------------------------------------------------------------
// kleinian: the limit set of a Kleinian group, by the box-fold distance
// estimate of Jos Leys and Knighty. (kleinR, kleinI) are the group's
// generators. `box`, `inversionCenter`, `inversionRadius`, `size` and `fold`
// say which Kleinian box they act in; the named boxes are in
// js/presets/fractals.js. `offset` picks the slice that sits at the origin.
//
// docs/kleinian-limit-sets.md says what this draws.
//
// Has an orbit trap for colouring, the min of z over the orbit: a material
// may read `orbitTrapData` (docs/shape-data.md).
//----------------------------------------------------------------------------


vec2 klein_wrap(vec2 x, vec2 a, vec2 s){
    x -= s;
    return (x - a*floor(x/a)) + s;
}

//the estimate. a = R and b = I are the generators. Also fills the orbit trap.
float klein_de(vec3 z, float R, float I, int iter, vec3 offset,
               vec2 box, vec3 invCenter, float invRadius, float size, float fold,
               out vec3 trap){
    z /= size;
    z += offset;

    vec3 lz = z + vec3(1.0), llz = z + vec3(-1.0);

    //sphere inversion
    z -= invCenter;
    float d  = length(z);
    float d2 = d*d;
    z = (invRadius*invRadius/d2)*z;
    z += invCenter;

    float DF = 1.0;
    float a = R, b = I;
    float f = fold*sign(b);
    trap = vec3(1e4);

    for(int i = 0; i < iter; i++){
        z.x += b/a*z.y;
        z.xz = klein_wrap(z.xz, 2.0*box, -box);
        z.x -= b/a*z.y;

        //fold across the separation line
        if(z.y >= a*0.5 + f*(2.0*a-1.95)/4.0 * sign(z.x + b*0.5)
                        * (1.0 - exp(-(7.2-(1.95-a)*15.0)*abs(z.x + b*0.5)))){
            z = vec3(-b, a, 0.0) - z;
        }

        float ir = 1.0/dot(z, z);          //the Möbius generator
        z *= -ir;
        z.x = -b - z.x;
        z.y =  a + z.y;
        DF *= ir;

        trap = min(trap, z);

        if(dot(z-llz, z-llz) < 1e-5) break;   //stop on a 2-cycle
        llz = lz; lz = z;
    }

    float y  = min(z.y, a - z.y);
    float DE = min(y, 0.24)/max(DF, 1.0);
    //undo the sphere inversion: a distance D in the inverted space is
    //D*d²/(R² + d*D) in the original. For R < 1 this uses R in place of R²,
    //which is smaller and so safe, and is what each box's fudge was tuned to.
    DE = DE * d2 / (invRadius*max(invRadius, 1.0) + d*DE);
    return size * DE;
}


// p is in the fractal's own coordinates. The estimate is too large near the
// thin surface, so the march steps by `fudge` times it. Each box needs its
// own value, chosen by eye.
float kleinianDistance(vec3 p, float kleinR, float kleinI, int iterations, vec3 offset,
                       vec2 box, vec3 inversionCenter, float inversionRadius,
                       float size, float fold, float fudge){
    vec3 trap;
    return fudge * klein_de(p, kleinR, kleinI, iterations, offset,
                            box, inversionCenter, inversionRadius, size, fold, trap);
}

// the orbit trap: the min of z over the orbit
vec3 kleinianOrbitTrapData(vec3 q, float kleinR, float kleinI, int iterations, vec3 offset,
                           vec2 box, vec3 inversionCenter, float inversionRadius,
                           float size, float fold){
    vec3 trap;
    klein_de(q, kleinR, kleinI, iterations, offset,
             box, inversionCenter, inversionRadius, size, fold, trap);
    return trap;
}
