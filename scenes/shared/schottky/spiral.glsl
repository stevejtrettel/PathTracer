// Rank-one Schottky group M A M^-1 with A(w) = q exp(i t) w
// and M(w) = (w-1)/(w+1). Extend both to spheres in 3-space.
// The seeds at i and -i are exchanged by w -> 1/w, which conjugates
// A to its inverse. Since M(1/w) = -M(w), one loop covers both ends.
vec3 spiralBall(vec2 w, float r){
    vec2 v = w + vec2(1., 0.);
    float k = 2./(dot(v, v) - r*r);
    return vec3(1. - k*v.x, k*v.y, k*r);
}

void spiralDistance(vec3 p, float contraction, float twist, int depth,
                    out float north, out float south){
    float q = contraction;
    mat2 stepMap = q*mat2(cos(twist), sin(twist), -sin(twist), cos(twist));
    vec2 w = vec2(0., 1.);
    // Bound the seed radius by the normalized separations from images
    // of both seeds. Beyond 8 steps radial separation alone suffices.
    float size = 0.24;
    vec2 a = w;
    for(int j = 1; j <= 8; ++j){
        a = stepMap*a;
        size = min(size, length(vec2(a.x, 1. - abs(a.y)))/(1. + length(a)));
    }
    float r = 0.98*size;
    float toTip = length(vec3(abs(p.x) - 1., p.yz));
    north = south = 1e5;
    for(int n = 0; n <= depth; ++n){
        vec3 b = spiralBall(w, r), d = spiralBall(-w, r);
        north = min(north, length(p - vec3(b.xy, 0.)) - b.z);
        south = min(south, length(p - vec3(d.xy, 0.)) - d.z);
        if(n > 0){
            north = min(north, length(p + vec3(d.xy, 0.)) - d.z);
            south = min(south, length(p + vec3(b.xy, 0.)) - b.z);
        }
        w = stepMap*w;
        r *= q;
        // M maps the ball of radius t < 1 into the ball about -1
        // of radius 2t/(1-t). The inverse iterates obey the same
        // bound about +1. Stop only when neither material can improve.
        float t = length(w) + r;
        if(t < 1. && toTip - 2.*t/(1. - t) > max(north, south)) break;
    }
}
