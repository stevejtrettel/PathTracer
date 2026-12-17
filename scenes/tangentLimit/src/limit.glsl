float least4(vec4 x){
    return min(min(x.x, x.y), min(x.z, x.w));
}

// The oriented sphere power h = (|p - c|^2 - r^2)/r and bend b = 1/r
// transform by the same linear reflection. For the enclosing sphere
// r is negative. In each column are two opposite mirrors.
float tangentOrbitDistance(vec3 p, int steps, float size, bool adaptive){
    float r = sqrt(0.5), rr = dot(p, p);
    vec4 a = vec4((rr + 0.5 - 2.*p)/r, rr/(1. - r) - (1. - r));
    vec4 b = vec4((rr + 0.5 + 2.*p)/r, (1. + r) - rr/(1. + r));
    vec4 u = vec4(vec3(1./r), 1./(1. - r));
    vec4 v = vec4(vec3(1./r), -1./(1. + r));
    float cap = 1e5;
    // Away from the mirrors a lower bound already gives a safe step.
    // Near a contact we must keep walking to resolve neighbouring balls.
    int previous = -1;
    float parentBend = 0.;
    for(int i = 0; i < 384; i++){
        vec4 x = a/(1. + sqrt(max(vec4(0.), 1. + a*u)));
        vec4 y = b/(1. + sqrt(max(vec4(0.), 1. + b*v)));
        if(previous >= 4) y[previous - 4] = 1e6;
        else if(previous >= 0) x[previous] = 1e6;
        vec4 nearD = min(x, y);
        float d = least4(nearD);
        int j = d == nearD.x ? 0 : d == nearD.y ? 1 : d == nearD.z ? 2 : 3;
        bool first = x[j] < y[j];
        float k = first ? u[j] : v[j];
        // Alternating tangent mirrors give nearly equal child and parent
        // radii. Resolve those tips further to avoid isolated terminal beads.
        bool resolved = k*size >= 1. && ((k - parentBend)*size >= 0.35 || k*size >= 2.5);
        if((i >= steps && (!adaptive || resolved)) || d > 0.002 || i == 383) return min(cap, d);
        parentBend = k;
        float h = first ? a[j] : b[j];
        nearD[j] = max(x[j], y[j]);
        cap = min(cap, least4(nearD));
        // Inversive distance 1 between tangent pairs, 3 between
        // opposite mirrors, and -1 for the mirror itself.
        a += 2.*h;
        b += 2.*h;
        u += 2.*k;
        v += 2.*k;
        if(first){
            a[j] = -h;
            b[j] += 4.*h;
            u[j] = -k;
            v[j] += 4.*k;
            previous = j;
        }else{
            b[j] = -h;
            a[j] += 4.*h;
            v[j] = -k;
            u[j] += 4.*k;
            previous = j + 4;
        }
    }
    return cap;
}
