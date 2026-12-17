// Each strike leaves a shallow paraboloid. At the bisector between two
// centers the deeper strike changes, making a fine ridge in the reflection.
float hammer_strike(vec3 q){
    vec3 cell = floor(q);
    vec3 f = fract(q);
    float nearest = 0.64;
    for(int i = 0; i < 8; ++i){
        vec3 corner = vec3(i & 1, (i >> 1) & 1, i >> 2);
        vec3 site = cell + corner;
        vec3 jitter = 0.4*(fieldCellPoint(site) - site - 0.5);
        vec3 v = f - corner - jitter;
        nearest = min(nearest, dot(v,v));
    }
    // Any omitted point is at least 1 - 0.2 away, outside the strike.
    return 0.64 - nearest;
}

float opHammer(vec3 p, float d, float scale, float depth, float seed){
    if(depth == 0.0) return d;
    vec3 q = p/scale + seed;
    float h = max(hammer_strike(q), hammer_strike(q + 13.5));
    // A strike of radius 0.8 has maximum slope 2*0.8.
    return (d + depth*h/0.64)/(1.0 + 2.5*depth/scale);
}
