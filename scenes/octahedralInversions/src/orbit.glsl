// Level k consists of R_i1 ... R_ik(D_j), with adjacent indices distinct.
// Choose the nearest allowed parent and bound all its siblings. Looking
// one level past the rim avoids a zero step on empty inversion mirrors.
vec2 octPath(vec3 p, int steps, bool core){
    float scale = 1., curvature = 0., cap = 1e8;
    vec3 prev = vec3(3.);
    bool throughCore = false;
    for(int i = 0; i <= steps; i++){
        vec3 c = vec3(0.);
        float r = 0.293;
        float d = core && prev != c ? length(p) - r : 1e20;
        float sibling = 1e20;
        for(int j = 0; j < 3; j++){
            vec3 axis = vec3(0.);
            axis[j] = p[j] < 0. ? -1. : 1.;
            if(axis == prev) axis = -axis;
            float gap = length(p - axis) - 0.706;
            if(gap < d){
                sibling = d;
                d = gap;
                c = axis;
                r = 0.706;
            } else sibling = min(sibling, gap);
        }
        throughCore = throughCore || c == vec3(0.);
        // If the folded gap is g, the original gap is at least
        // g / (scale + curvature*g) by the inversion distance identity.
        float dist = d/(scale + curvature*abs(d));
        if(i == steps) return vec2(min(cap, dist), float(throughCore));
        if(d > 0.025) return vec2(min(cap, dist), 0.);
        cap = min(cap, sibling/(scale + curvature*sibling));
        // All allowed children are at most 2.706 from this center
        // before inversion. Their images avoid a small ball at the pole.
        float hole = r*r/2.706 - length(p - c);
        if(hole > 0.005) return vec2(min(cap, hole/(scale + curvature*hole)), 0.);
        float inv = 1./length(p - c);
        curvature += scale*inv;
        float k = r*r*inv*inv;
        p = c + k*(p - c);
        scale *= k;
        prev = c;
    }
    return vec2(1., 0.);
}

float octOrbitDistance(vec3 p, int steps, bool core){
    return octPath(p, steps, core).x;
}

int octOrbitPartData(vec3 p, int steps, bool core){
    return int(octPath(p, steps, core).y);
}
