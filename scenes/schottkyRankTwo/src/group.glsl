// A(z) = q exp(it) z. B(z) = 1 + R² exp(i angle)/(z+1).
// For s = ±1 the disks A^n D(s, R) are pairwise disjoint.
// Inside one such disk, undo A^n and the pairing, then exclude
// the inverse branch. Outside, only images of the two seeds remain.
mat2 turnBranch(float a){
    return mat2(cos(a), sin(a), -sin(a), cos(a));
}

void branchesDistance(vec3 p, float angle, int levels, float pairRadius,
                      out float north, out float south){
    const float q = 0.91, t = 0.41;
    float R = pairRadius;
    float scale = 1., curvature = 0., excluded = 0.;
    vec2 balls = vec2(1e6);
    float bound = 1e6;
    for(int level = 0; level <= levels; level++){
        float extent = level == 0 ? 62. : 30.;
        float n = clamp(round(log(max(length(p), 1e-8))/log(q)), -extent, extent);
        float factor = pow(q, -n);
        p.xy = turnBranch(-n*t)*p.xy;
        p *= factor;
        scale *= factor;
        vec2 nearSeed = vec2(1e6);
        float signDisk = 0., index = 0.;
        float other = 1e6;
        vec2 w = pow(q, -5.)*turnBranch(-5.*t)[0];
        mat2 stepA = q*turnBranch(t);
        for(int i = -5; i <= 5; i++){
            float j = n + float(i);
            float r = length(w);
            if(abs(j) <= extent){
                vec3 center = vec3(-w.y, w.x, 0.);
                nearSeed = min(nearSeed, vec2(length(p - center), length(p + center)) - 0.199*r);
                if(level < levels){
                    float s = dot(p.xy, w) < 0. ? -1. : 1.;
                    if(j == 0. && s == excluded) s = -s;
                    float d = length(p - vec3(s*w, 0.));
                    if(d < R*r){
                        signDisk = s;
                        index = float(i);
                    } else other = min(other, d - (R*R/0.175)*r);
                }
            }
            w = stepA*w;
        }
        // Radial lower bounds for all powers outside the local window.
        if(n + 6. <= extent) other = min(other, length(p) - 1.2*pow(q, 6.));
        if(n - 6. >= -extent) other = min(other, 0.8*pow(q, -6.) - length(p));
        // Pull the bounds back through the similarities and inversions.
        balls = min(balls, nearSeed/(scale + curvature*abs(nearSeed)));
        bound = min(bound, other/(scale + curvature*other));
        if(signDisk == 0.) break;
        factor = pow(q, -index);
        p.xy = turnBranch(-index*t)*p.xy;
        p *= factor;
        scale *= factor;
        p.x -= signDisk;
        float inv = 1./max(length(p), 1e-12);
        curvature += scale*inv;
        float k = R*R*inv*inv;
        p.xy = turnBranch(angle)*vec2(p.x, -p.y);
        p *= k;
        scale *= k;
        p.x -= signDisk;
        excluded = -signDisk;
    }
    north = min(balls.x, max(bound, 0.000012));
    south = min(balls.y, max(bound, 0.000012));
}
