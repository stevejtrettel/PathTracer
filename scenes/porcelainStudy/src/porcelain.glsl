// Cobalt foliage under a clear glaze. A tapered stroke follows a bowed
// centre line, with pigment concentrated along one edge of the brush.
float porcelainLeaf(vec2 p, vec2 tip, float bend){
    float t = dot(p, tip)/dot(tip, tip);
    if(t <= 0. || t >= 1.) return 0.;
    float arch = 4.*t*(1. - t);
    float y = dot(p, normalize(vec2(-tip.y, tip.x))) - bend*arch;
    float width = 0.065*arch*(1.3 - 0.6*t);
    float wash = 1. - smoothstep(width - 0.008, width + 0.008, abs(y));
    return wash*(0.73 + 0.25*smoothstep(-width, width, y));
}

float porcelainStem(float y){
    return 0.12*sin(4.2*y) + 0.025*sin(7.4*y);
}

vec3 porcelainColor(vec3 q, float density, vec3 cobalt){
    vec3 p = density*q;
    vec2 v = mat2(0.8, -0.6, 0.6, 0.8)*p.xy + vec2(0.42, -0.36)*p.z;
    v += 0.07*vec2(fbm(3.*p), fbm(3.*p + 8.));
    float column = floor(v.x + 0.5);
    float x = v.x - column;
    float y = v.y + 3.*fieldHash(vec3(column));
    float line = abs(x - porcelainStem(y));
    float ink = 1. - smoothstep(0.006, 0.017 + 0.01*fbm(5.*p), line);

    // Alternate sprays to either side of the stem.
    for(int i = 0; i < 2; i++){
        float k = floor(y/0.49) - float(i);
        float start = 0.49*k;
        float side = mod(k, 2.)*2. - 1.;
        vec2 a = vec2(side*(x - porcelainStem(start)), y - start);
        float brush = fieldHash(vec3(column, k, 3.));
        ink = max(ink, porcelainLeaf(a, vec2(0.28 + 0.06*brush, 0.15), 0.028));
        ink = max(ink, porcelainLeaf(a, vec2(0.135, 0.29 + 0.105*brush), -0.026));
        float berry = length(a - vec2(0.27, 0.29 + 0.055*brush));
        ink = max(ink, 1. - smoothstep(0.031, 0.046, berry));
    }
    vec3 white = vec3(0.91, 0.92, 0.87);
    return mix(white, cobalt, ink*(0.93 + 0.07*fbm(37.*p)));
}
