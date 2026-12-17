// Distance to all nested mirror surfaces, retaining every generation.
// Only the part inside the enclosing mirror is displayed.
float nestedMirrors(vec3 p, int generations){
    float r = sqrt(0.5), rr = dot(p, p);
    // Each column is a pair of opposite mirrors. Store their normalized
    // powers at p and their signed curvatures.
    vec4 a = vec4((rr + 0.5 - 2.*p)/r, rr/(1. - r) - (1. - r));
    vec4 b = vec4((rr + 0.5 + 2.*p)/r, (1. + r) - rr/(1. + r));
    vec4 u = vec4(vec3(1./r), 1./(1. - r));
    vec4 v = vec4(vec3(1./r), -1./(1. + r));
    float result = abs(length(p) - (1. + r));
    int prev = 7;
    for(int i = 0; i <= generations; i++){
        vec4 x = a/(1. + sqrt(max(vec4(0.), 1. + a*u)));
        vec4 y = b/(1. + sqrt(max(vec4(0.), 1. + b*v)));
        if(prev >= 4) y[prev - 4] = 1e5;
        else x[prev] = 1e5;
        vec4 nearD = min(x, y);
        float d = min(min(nearD.x, nearD.y), min(nearD.z, nearD.w));
        result = min(result, abs(d));
        // Disjoint siblings lie beyond the wall of the containing ball.
        // Outside every child, no descendant can be closer.
        if(d >= 0. || i == generations) break;
        int j = d == nearD.x ? 0 : d == nearD.y ? 1 : d == nearD.z ? 2 : 3;
        bool first = x[j] < y[j];
        float h = first ? a[j] : b[j];
        float k = first ? u[j] : v[j];
        // Reflect the other seven mirrors in the containing sphere.
        a += 2.*h;
        b += 2.*h;
        u += 2.*k;
        v += 2.*k;
        if(first){
            a[j] = -h;
            b[j] += 4.*h;
            u[j] = -k;
            v[j] += 4.*k;
            prev = j;
        } else {
            b[j] = -h;
            a[j] += 4.*h;
            v[j] = -k;
            u[j] += 4.*k;
            prev = j + 4;
        }
    }
    return result;
}
