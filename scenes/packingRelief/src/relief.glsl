// Try a different rule here. With integer input, round away the
// last few bits of float error before doing arithmetic on the bend.
bool primeBend(float curvature){
    // Consecutive integers above 2^24 cannot be distinguished in float.
    if(curvature >= 16777216.0) return false;
    int n = int(round(curvature));
    if(n < 2) return false;
    for(int d=2; d<=n/d; d++){
        if(n % d == 0) return false;
    }
    return true;
}

float columnHeight(PackingCircle circle, int rule){
    float k = circle.curvature;
    // Limit the extra height of very narrow prime columns.
    if(rule == 1) return 0.045 + (primeBend(k) ? min(0.14,2.5*circle.radius) : 0.0);
    if(rule == 2) return 0.18/(1.0 + float(circle.generation));
    return 0.45/sqrt(k);
}

// Keep the outside of the wire on the original circumference.
float reliefProfile(vec3 p, PackingCircle circle, bool showRings, int rule, float rise){
    float r = circle.radius;
    if(showRings){
        float wire = 0.09*r;
        return length(vec2(circle.gap+wire,p.z)) - wire;
    }

    float rho = circle.gap+r;
    float h = rise*columnHeight(circle,rule);
    float bevel = min(0.012*r,0.2*h);
    return sdBox2D(vec2(rho,p.z-0.5*h),vec2(r,0.5*h),bevel);
}

// Evaluate the seed circles, then one new circle per replacement.
// A taller neighbour can be closer than the circle directly below p.
float reliefDistance(vec3 p, mat4 seed, int steps, float bendScale, float extent, bool showRings, int rule, float rise){
    vec4 balls[5];
    int first = descartesStart(seed,balls);
    float best = 10.0;
    for(int i=first; i<4+steps; i++){
        PackingCircle circle;
        if(!descartesNext(balls,i,vec3(p.xy,0),seed,bendScale,circle)) break;
        if(circle.gap < best) best = min(best,reliefProfile(p,circle,showRings,rule,rise));
    }
    if(seed[0].w == 0.0) best = max(best,abs(p.x)-extent);
    return 0.48*best;
}

PackingCircle reliefPackingData(vec3 q, mat4 seed, int steps, float bendScale){
    return descartesPackingData(q,seed,steps,bendScale);
}
