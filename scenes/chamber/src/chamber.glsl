// One joint, four bars and a little enamel tile in a {4,4,5} chamber.
const vec3 symbol445 = vec3(4, 4, 5);
const int halfSpaceView = 1;

// The mirrors x = 0 and y = 0 make four copies of k, the corners of
// a rectangle. In Klein coordinates its plane is simply z = k.z.
// Normalize each plane before measuring hyperbolic distance to it.
float enamel(vec4 x, vec3 k){
    vec3 side = (x.xyz - k*x.w)/sqrt(1.0 - k*k);
    return asinh(max(max(-side.x, -side.y), abs(side.z)));
}

vec3 lantern(vec3 p, vec3 position, vec3 radii, float bend){
    CoxeterMirrors m = coxeterMirrors(symbol445);
    p = hypHalfSpaceBend(p, vec2(0, bend));
    vec4 x = coxeterChamber(p, symbol445, halfSpaceView, vec3(0));
    vec3 k = coxeterSeed(m, position);

    // Switch to the Poincaré ball for lengths.
    vec3 q = hypProject(x);
    vec3 a = k/(1.0 + sqrt(1.0 - dot(k, k)));

    // Join a to its image across each mirror. The two halves of
    // each bar meet at right angles to the mirror.
    float left = hypSegmentDistance(q, a, vec3(-a.x, a.yz));
    float front = hypSegmentDistance(q, a, vec3(a.x, -a.y, a.z));
    float right = hypSegmentDistance(q, a, hypReflect(a, m.slant));
    float rear = hypSegmentDistance(q, a, hypReflect(a, vec4(0, m.side, 0)));
    float bars = min(min(left, right), min(front, rear));

    vec3 d = vec3(hypDistance(q, a), bars, enamel(x, k)) - radii;
    if(radii.z == 0.0) d.z = 1e6;
    return d;
}

float lanternsDistance(vec3 p, vec3 position, vec3 radii, float bend, float cut){
    if(p.z < 0.5*cut) return cut - p.z;
    vec3 d = lantern(p, position, radii, bend);
    return max(cut - p.z, hypHalfSpaceStep(p, min(d.x, min(d.y, d.z))));
}

int lanternsPartData(vec3 q, vec3 position, vec3 radii, float bend){
    vec3 d = lantern(q, position, radii, bend);
    if(d.x <= min(d.y, d.z)) return 0;
    return d.y <= d.z ? 1 : 2;
}
