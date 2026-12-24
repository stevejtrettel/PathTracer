// A brass tray with a recessed bed at z = 0. Each tile is cut inside
// its packing circle.

// Half the lift at r = 0.065. Small pieces approach stock + lift.
float tileHeight(float r, float stock, float lift){
    float t = r/0.065;
    return stock + lift/(1. + t*t);
}

float trayBound(vec3 p, float stock, float lift){
    return max(length(p.xy) - 1.055, max(-0.084 - p.z, p.z - max(0.068, stock + lift)));
}

float cutRadius(float r, float kerf){
    return r - min(0.5*kerf, 0.19*r);
}

float tileProfile(float rho, float z, float cut, float height, float bottom){
    float bevel = min(0.006, 0.16*cut);
    return sdBox2D(vec2(rho, z - 0.5*(height + bottom)), vec2(cut, 0.5*(height - bottom)), bevel);
}

float trayDistance(vec3 p, mat4 seed, int steps, float bendScale,
                   float stock, float kerf, float lift){
    float rho = length(p.xy);
    float base = sdBox2D(vec2(rho, p.z + 0.042), vec2(1.055, 0.042), 0.009);
    float rim = sdBox2D(vec2(rho - 1.03, p.z - 0.026), vec2(0.025, 0.042), 0.006);
    float best = min(base, rim);
    if(p.z < -0.01 || rho > 1.06) return best;
    DescartesWalk walk = descartesStart(vec3(p.xy, 0), seed, steps, bendScale);
    PackingCircle disk;
    while(descartesNext(walk, disk)){
        float r = disk.radius;
        float cut = cutRadius(r, kerf);
        if(cut < 0.003 || disk.gap + r - cut > best) continue;
        float d = tileProfile(disk.gap + r, p.z, cut, tileHeight(r, stock, lift), -0.01);
        best = min(best, d);
    }
    return 0.45*best;
}

// Sample the same vein field even after a tile is moved.
struct InlayTile {
    vec2 grainOffset;
    float radius;
    float curvature;
};

InlayTile movedTile(vec2 home, vec2 current, float radius, float curvature){
    return InlayTile(3.7*home + (home - current), radius, curvature);
}

InlayTile trayTileData(vec3 q, mat4 seed, int steps, float bendScale){
    PackingCircle c = descartesNearest(vec3(q.xy, 0), seed, steps, bendScale);
    return movedTile(c.center, c.center, c.radius, c.curvature);
}

// Classify by the bend of the packing circle, not of the cut tile.
int tileClass(float bend, int rule){
    int k = int(round(bend));
    if(rule == 1) return k % 5;
    if(rule == 2){
        for(int i = 2; i*i <= k; i++) if(k%i == 0) return 0;
        return 3;
    }
    // gcd(k, 6) = 1, 2, 3, 6.
    return (k%2 == 0 ? 1 : 0) + (k%3 == 0 ? 2 : 0);
}

// Slice a warped vein field through the thickness of each piece.
vec3 mineral(vec3 q, InlayTile disk, vec3 dye){
    vec3 v = q + vec3(disk.grainOffset, 0.);
    float cloud = fbm(6.*v);
    float band = 5.*v.y + 2.5*v.x + 3.1*cloud + 0.55*fbm(22.*v);
    float seam = 1. - smoothstep(0., 0.065, abs(fract(band) - 0.5));
    return dye*(0.56 + 0.8*cloud + 0.12*sin(6.283*band)) +
           vec3(0.115, 0.13, 0.09)*seam*(0.3 + cloud);
}

vec3 walnut(vec2 xy){
    vec2 v = vec2(dot(xy, vec2(0.94, 0.34)), dot(xy, vec2(-0.34, 0.94)));
    float warp = fbm(vec3(v*vec2(1.8, 4.), 1.7));
    float grain = fbm(vec3(v*vec2(3., 115.), 3.3) + vec3(0, 8.*warp, 0));
    float band = sin(92.*v.y + 18.*warp + 3.*grain);
    return mix(vec3(0.029, 0.011, 0.007), vec3(0.19, 0.074, 0.032),
               smoothstep(0.08, 0.95, 0.73*grain + 0.27*warp + 0.09*band));
}

// Cleavage follows a diagonal grain, with soft mineral flecks between layers.
vec3 honedSlate(vec2 xy){
    vec2 v = mat2(0.8, 0.6, -0.6, 0.8)*xy;
    float drift = fbm(vec3(3.*v, 4.1));
    float layers = fbm(vec3(v*vec2(4., 32.) + vec2(0., 6.*drift), 1.8));
    float fleck = valueNoise(vec3(390.*v, 1.7));
    float tone = 0.55*drift + 0.45*layers + 0.15*(fleck - 0.5);
    return mix(vec3(0.019, 0.024, 0.031), vec3(0.086, 0.104, 0.119), smoothstep(0.19, 0.82, tone));
}
