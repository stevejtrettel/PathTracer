// Pseudo-Kleinian distance estimate after Jos Leys and Knighty.
// On z = 0, write ζ = x + iy. The generator is B(ζ) = μ + 1/ζ.
// See docs/kleinian-limit-sets.md for the extension to space.

// Wrap x and z into one cell. Its center slides from 0 to μ.x
// as y goes from 0 to μ.y.
vec3 kleinianCell(vec3 p, vec2 mu, vec2 box){
    float shift = (mu.x / mu.y) * p.y;
    p.x -= shift;
    p.xz = mod(p.xz + box, 2.0 * box) - box;
    p.x += shift;
    return p;
}

// Empirical dividing curve through μ/2. With fold = 0 it is horizontal.
float kleinianWall(float x, vec2 mu, float fold){
    float u = x - 0.5 * mu.x;
    float height = fold * sign(-mu.x) * (2.0 * mu.y - 1.95) / 4.0;
    float decay = 7.2 + 15.0 * (mu.y - 1.95);
    return 0.5 * mu.y + height * sign(u) * (1.0 - exp(-decay * abs(u)));
}

float kleinian_orbit(vec3 p, vec2 mu, vec2 box, float fold, int iterations, out vec3 trap){
    float scale = 1.0;
    vec3 previous = p;
    trap = vec3(1e4);

    for(int i = 0; i < iterations; i++){
        vec3 start = p;
        p = kleinianCell(p, mu, box);
        if(p.y >= kleinianWall(p.x, mu, fold)){
            p = vec3(mu, 0.0) - p;
        }

        // B is unit inversion, a half-turn about x, then translation by μ.
        opInvert(p, scale, 1.0);
        p.yz = -p.yz;
        p.xy += mu;
        trap = min(trap, p);

        // Stop when two steps bring us back to the same point.
        vec3 delta = p - previous;
        if(i > 0 && dot(delta, delta) < 1e-5) break;
        previous = start;
    }

    // The real axis and its image under B extend to two planes.
    float slab = min(p.y, mu.y - p.y);
    return min(slab, 0.24) / max(scale, 1.0);
}

// Optional inversion of the whole scene. Keep its finite-step correction
// separate from the infinitesimal magnification inside the orbit.
float kleinianMap(vec3 p, vec2 mu, vec2 box, float fold, int iterations,
                  vec3 center, float radius, out vec3 trap){
    if(radius == 0.0) return kleinian_orbit(p, mu, box, fold, iterations, trap);

    vec3 q = p - center;
    float r = length(q);
    if(r == 0.0){
        trap = vec3(0.0);
        return 0.0;
    }
    float r2 = r * r;
    q *= radius * radius / r2;
    float d = kleinian_orbit(center + q, mu, box, fold, iterations, trap);

    // For radii below one, the presets use a shorter step outside the set.
    return d * r2 / (radius * max(radius, 1.0) + r * d);
}

float kleinianDistance(vec3 p, float kleinR, float kleinI, int iterations, vec3 offset,
                       vec2 box, vec3 inversionCenter, float inversionRadius,
                       float size, float fold, float fudge){
    vec2 mu = vec2(-kleinI, kleinR);
    vec3 trap;
    float d = kleinianMap(p / size + offset, mu, box, fold, iterations,
                          inversionCenter, inversionRadius, trap);
    return fudge * (size * d);
}

vec3 kleinianOrbitTrapData(vec3 q, float kleinR, float kleinI, int iterations, vec3 offset,
                           vec2 box, vec3 inversionCenter, float inversionRadius,
                           float size, float fold){
    vec2 mu = vec2(-kleinI, kleinR);
    vec3 trap;
    kleinianMap(q / size + offset, mu, box, fold, iterations,
                inversionCenter, inversionRadius, trap);
    return trap;
}
