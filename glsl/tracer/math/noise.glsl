// See docs/material-fields.md for examples and displacement bounds.

// One repeatable value per lattice point.
float fieldHash(vec3 p){
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

// Blend the eight corner values with zero slope across each cell face.
float valueNoise(vec3 p){
    vec3 cell = floor(p);
    vec3 t = smoothstep(0., 1., fract(p));

    // Interpolate along the four x edges, then along y and z.
    float x00 = mix(fieldHash(cell),               fieldHash(cell + vec3(1,0,0)), t.x);
    float x10 = mix(fieldHash(cell + vec3(0,1,0)), fieldHash(cell + vec3(1,1,0)), t.x);
    float x01 = mix(fieldHash(cell + vec3(0,0,1)), fieldHash(cell + vec3(1,0,1)), t.x);
    float x11 = mix(fieldHash(cell + vec3(0,1,1)), fieldHash(cell + vec3(1,1,1)), t.x);
    return mix(mix(x00, x10, t.y), mix(x01, x11, t.y), t.z);
}

// Four octaves for pigment. The weights sum to 15/16, with mean near 0.47.
float fbm(vec3 p){
    float sum = 0.;
    float amplitude = 0.5;
    for(int octave = 0; octave < 4; ++octave){
        sum += amplitude * valueNoise(p);
        p *= 2.03;
        amplitude *= 0.5;
    }
    return sum;
}

// Two octaves for smoother, cheaper displacement. Normalize to [0, 1].
float fbm2(vec3 p){
    return (0.5*valueNoise(p) + 0.25*valueNoise(2.03*p)) / 0.75;
}

// Bend the coordinates before sampling a pattern. Offsets separate the axes.
vec3 fieldWarp(vec3 p, float amount){
    vec3 offset = vec3(
        fbm(p),
        fbm(p + vec3(5.2, 1.3, 7.1)),
        fbm(p + vec3(9.7, 3.1, 0.4))
    );
    return p + amount*offset;
}

// One feature point per unit cube.
vec3 fieldCellPoint(vec3 cell){
    return cell + vec3(fieldHash(cell), fieldHash(cell + 31.7), fieldHash(cell + 77.3));
}

// The two nearest sites among 27 neighboring cells, in cell units.
// This local search is approximate. Geometry uses bounded jitter in crack.glsl.
void worleyF(vec3 p, float freq, out float first, out float second){
    vec3 q = freq*p;
    vec3 cell = floor(q);
    float best = 12., runnerUp = 12.; // Each coordinate differs by at most two.
    for(int x = -1; x <= 1; ++x)
    for(int y = -1; y <= 1; ++y)
    for(int z = -1; z <= 1; ++z){
        vec3 delta = q - fieldCellPoint(cell + vec3(x, y, z));
        float d2 = dot(delta, delta);
        runnerUp = min(runnerUp, max(best, d2));
        best = min(best, d2);
    }
    first = sqrt(best);
    second = sqrt(runnerUp);
}

// Small near a site. Use for pores and inclusions.
float worley(vec3 p, float freq){
    float first, second;
    worleyF(p, freq, first, second);
    return first;
}

// Small where two sites compete. Use for cracks in a glaze.
float worleyEdge(vec3 p, float freq){
    float first, second;
    worleyF(p, freq, first, second);
    return second - first;
}
