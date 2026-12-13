// Scenes can request these functions for a material, a Julia stack, or both.
#ifndef COMPLEX_DYNAMICS
#define COMPLEX_DYNAMICS

struct QuadraticOrbit {
    vec2 z;
    int steps;
    bool escaped;
    float smoothSteps;
    float trap;
};

vec2 quadraticStep(vec2 z, vec2 c){ return cMul(z,z) + c; }

// The escape radius satisfies R² - |c| >= R. For |c|<=2 use R=2.
// The trap samples at least one image, even if the seed already escaped.
QuadraticOrbit quadraticOrbit(vec2 z, vec2 c, int iterations){
    float radius = max(2., 0.5+sqrt(0.25+length(c)));
    float trap = 1.e30;
    int i = 0;
    while(i < iterations && length(z) <= radius){
        z = quadraticStep(z,c);
        trap = min(trap, length(z));
        ++i;
    }
    bool escaped = length(z) > radius;
    float count = float(i);
    if(escaped){
        // Refine only the color, without changing the first escape or trap.
        vec2 w = z;
        for(int j=0; j<3 && length(w)<16.; ++j){
            w = quadraticStep(w,c);
            count += 1.;
        }
        count -= log2(log(length(w))/log(16.));
    }
    return QuadraticOrbit(z, i, escaped, count, i == 0 ? length(quadraticStep(z,c)) : trap);
}

struct NewtonOrbit {
    vec2 z;
    int steps;
    int root;
};

// Newton's method for z³ - 1. Roots are numbered counterclockwise from 1.
// A pole or an exhausted budget has no assigned root.
NewtonOrbit newtonCubic(vec2 z, int iterations){
    const vec2 omega = vec2(-0.5, 0.8660254037844386);
    for(int i=0; i<=iterations; ++i){
        if(length(z-vec2(1,0)) < 0.0001) return NewtonOrbit(z,i,0);
        if(length(z-omega) < 0.0001) return NewtonOrbit(z,i,1);
        if(length(z-cConj(omega)) < 0.0001) return NewtonOrbit(z,i,2);
        if(i == iterations || dot(z,z) < 1.e-16) return NewtonOrbit(z,i,-1);
        vec2 inverseZ = cConj(z)/dot(z,z);
        z = (2.*z + cMul(inverseZ,inverseZ))/3.;
    }
    return NewtonOrbit(z,iterations,-1);
}

// Finite lemniscates |f_c^iterations(z)| = 4. speed bounds the change
// of c per unit displacement. Only the parameter plane has a fixed seed.
// Propagate a disk containing every orbit from a ball of radius r around p.
// The error grows by (2|z|+error)*error + speed*r. Shrinking r by t<=1
// shrinks the error by at least that factor, by convexity. Keep the disk
// small enough to avoid overflow and shrink it once more at the final test.
float quadraticDisk(vec2 z, vec2 c, float speed, bool fixedSeed, int iterations, float r){
    float error = fixedSeed ? 0. : r;
    float escape = max(4., 1.+sqrt(length(c) + speed*r));
    for(int i=0; i<iterations; ++i){
        float modulus = length(z);
        if(modulus > escape + 0.5*error) return 0.5*r;
        error = (2.*modulus + error)*error + speed*r;
        z = quadraticStep(z,c);
        if(i+1 == iterations) break;
        float shrink = 1./max(1.,error);
        r *= shrink;
        error *= shrink;
    }
    return r*clamp((length(z)-4.)/max(error,1.e-30), -1., 1.);
}

// Refine the disk estimate near the sheet. A large initial disk
// amplifies the quadratic error and can make a distant point look close.
float quadraticLevel(vec2 z, vec2 c, float speed, bool fixedSeed, int iterations){
    float d = quadraticDisk(z,c,speed,fixedSeed,iterations,0.5);
    if(abs(d) >= 0.02) return d;
    return quadraticDisk(z,c,speed,fixedSeed,iterations,max(0.004,12.*abs(d)));
}

float juliaStackDistance(vec3 p, vec2 center, vec2 slope, int iterations){
    return quadraticLevel(p.xy, center + p.z*slope, length(slope), false, iterations);
}

// Extrusions of finite filled sets. The slab bound avoids evaluating
// an orbit on the way down from the camera or up toward a light.
float mandelbrotCutoutBound(vec3 p, float halfDepth){
    return max(abs(p.z)-halfDepth, length(p.xy)-4.);
}
float mandelbrotCutoutDistance(vec3 p, int iterations, float halfDepth){
    float d = quadraticLevel(vec2(0.), p.xy, 1., true, iterations);
    return opExtrusion(d,p.z,halfDepth,0.);
}

float juliaCutoutBound(vec3 p, vec2 c, float halfDepth){
    return max(abs(p.z)-halfDepth, length(p.xy)-max(4.,1.+sqrt(length(c))));
}
float juliaCutoutDistance(vec3 p, vec2 c, int iterations, float halfDepth){
    float d = quadraticLevel(p.xy, c, 0., false, iterations);
    return opExtrusion(d,p.z,halfDepth,0.);
}

vec2 juliaStackParameterData(vec3 q, vec2 center, vec2 slope){
    return center + q.z*slope;
}
#endif
