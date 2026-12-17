// Costa's minimal surface on a square torus. By symmetry we only need
// the square 0 <= u,v <= 1/2. Write w = u + iv and a = pi*w.
//
// The first logarithmic derivative of a theta function is L = f'/f.
// Its derivative L' = f''/f - L² gives the two tangent vectors below.
vec2 costaLogSecond(vec2 f, vec2 second, vec2 L){
    return cDiv(second,f) - cMul(L,L);
}

vec3 costa_eval(vec2 w, out vec3 du, out vec3 dv){
    // q = exp(-pi). Keep the first three harmonics of each theta series.
    const float q = 0.04321391826377, q2 = 0.00186744273171;
    const float q4 = 3.487342356e-6, q6 = 6.512412136e-9, q9 = 5.255485176e-13;
    const float k = PI/(2.0*6.875185818);

    // Complex cos(a), sin(a), then the multiples by angle addition.
    vec2 a = PI*w;
    vec2 cs = vec2(cos(a.x),sin(a.x));
    vec2 hc = vec2(cosh(a.y),sinh(a.y));
    vec2 c = cConj(cs*hc), s = cs.yx*hc;
    vec2 c2 = 2.0*cMul(c,c) - vec2(1,0), s2 = 2.0*cMul(s,c);
    vec2 c3 = cMul(c2,c) - cMul(s2,s),   s3 = cMul(s2,c) + cMul(c2,s);
    vec2 c4 = 2.0*cMul(c2,c2) - vec2(1,0), s4 = 2.0*cMul(s2,c2);
    vec2 c5 = cMul(c4,c) - cMul(s4,s),   s5 = cMul(s4,c) + cMul(c4,s);
    vec2 c6 = 2.0*cMul(c3,c3) - vec2(1,0), s6 = 2.0*cMul(s3,c3);

    // Theta 1, 2 and 4. The common factor 2 exp(-pi/4) in the first
    // two cancels from their log derivatives. Restore it in the height.
    vec2 A = s - q2*s3 + q6*s5;
    vec2 B = c + q2*c3 + q6*c5;
    vec2 C = vec2(1,0) - 2.0*q*c2 + 2.0*q4*c4 - 2.0*q9*c6;

    // Differentiate with respect to a. Each harmonic brings down its order.
    vec2 L = cDiv(c - 3.0*q2*c3 + 5.0*q6*c5, A);
    vec2 M = cDiv(-s - 3.0*q2*s3 - 5.0*q6*s5, B);
    vec2 N = cDiv(4.0*q*s2 - 8.0*q4*s4 + 12.0*q9*s6, C);
    vec2 dL = costaLogSecond(A, -s + 9.0*q2*s3 - 25.0*q6*s5, L);
    vec2 dM = costaLogSecond(B, -c - 9.0*q2*c3 - 25.0*q6*c5, M);
    vec2 dN = costaLogSecond(C, 8.0*q*c2 - 32.0*q4*c4 + 72.0*q9*c6, N);

    // Differentiate in u and v using da/du = pi and da/dv = i*pi.
    vec2 dx =  0.5*PI*PI*(dL - k*(dM-dN));
    vec2 dy = -0.5*PI*PI*(dL + k*(dM-dN));
    vec2 dh = sqrt(PI/2.0)*PI*(M-N);
    du = vec3(dx.x, dy.y, dh.x);
    dv = vec3(-dx.y, dy.x - PI, -dh.y);

    float x =  0.5*PI*(L.x - k*(M.x-N.x));
    float y = -0.5*PI*(L.y + k*(M.y-N.y)) - PI*w.y;
    float h = sqrt(PI/8.0)*log(4.0*exp(-PI/2.0)*dot(B,B)/dot(C,C));
    return vec3(x,y,h);
}

vec4 costaPatch(vec3 p){
    // Fold into the first octant. Negative height exchanges the axes.
    vec3 target = abs(p.xzy);
    if(p.y < 0.0) target.xy = target.yx;

    // The generated grid gives a starting guess. Keep the closest
    // iterate if a later projection runs away towards a puncture.
    vec2 w = costaSeed(target);
    vec4 best = vec4(w,100.0,0.0);
    for(int i=0; i<5; ++i){
        vec3 du, dv;
        vec3 delta = target - costa_eval(w,du,dv);
        float gap = length(delta);
        if(!(gap < best.z)) break;
        best = vec4(w,gap,length(du));

        vec2 stepUV = conformalStep(delta,du,dv);
        if(dot(stepUV,stepUV) < 1e-13) break;
        w = clamp(w + stepUV, vec2(0), vec2(0.5));
    }
    return best;
}

// Cylinder cut in the xz plane, with the planar end at y=0 asymptotically.
// The seed grid covers radii up to 3.1 and shell half-widths up to 0.05.
float costaBound(vec3 p, float radius){
    return max(length(p.xz) - radius, abs(p.y) - 3.2);
}

float costaDistance(vec3 p, float radius, float thickness){
    float bound = costaBound(p,radius);
    if(bound > 0.05) return bound;
    // Limit long steps across cells where the nearest sheet changes.
    float gap = costaPatch(p).z - thickness;
    return max(bound, min(0.19, 0.64*gap));
}

// Unfold to the unit torus. z is distance to the sheet, w its length scale.
vec4 costaChartData(vec3 q){
    vec4 data = costaPatch(q);
    if(q.y < 0.0) data.xy = data.yx;
    if(q.x < 0.0) data.x = 1.0 - data.x;
    if(q.z < 0.0) data.y = 1.0 - data.y;
    return data;
}
