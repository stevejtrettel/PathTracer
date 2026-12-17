// Sphere-lattice erosion after Inigo Quilez's fbmSDF.
// https://iquilezles.org/articles/fbmsdf

// The nearest lattice point gives an upper bound on the sphere field.
// Only centers within that distance plus the largest radius can win.
// The smooth intersection doesn't need distances beyond limit.
float opCarveCell(vec3 p, float radius, float limit){
    vec3 cell = round(p);
    vec3 f = p - cell;
    float d = min(length(f), limit);
    float reach = d + radius;
    ivec3 lo = ivec3(ceil(f - reach));
    ivec3 hi = ivec3(floor(f + reach));
    for(int x = lo.x; x <= hi.x; ++x)
    for(int y = lo.y; y <= hi.y; ++y)
    for(int z = lo.z; z <= hi.z; ++z){
        vec3 c = vec3(x,y,z);
        float r = fieldHash(cell + c);
        d = min(d, length(f - c) - radius*r*r);
    }
    return d;
}

float opCarveFbm(vec3 p, float d, int octaves, float erosion, float gain, float blend,
                 float seed, float scale, float depth){
    if(depth == 0.0 || erosion == 0.0) return d;
    mat3 turn = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
    vec3 q = p/scale + seed;
    float radius = 0.7*erosion;
    float original = d;
    float lip = 1.0;

    // Each pass halves the spacing and multiplies height by gain.
    // Smooth intersection preserves the larger slope bound.
    for(int i = 0; i < octaves && scale > 0.0; ++i){
        if(i > 0) lip *= max(1.0, 2.0*gain);
        float limit = blend - d/scale;
        if(limit > -radius){
            d = opSmoothIntersect(d, -scale*opCarveCell(q, radius, limit), scale*blend);
        } else if(gain <= 0.5) break;
        q = 2.0*(turn*q);
        scale *= gain;
    }

    // Optional soft depth limit. Its derivative lies in [0,1].
    if(depth > 0.0){
        float cut = max(0.0, d - original);
        d = original + depth*cut/(depth + cut);
    }
    return d/lip;
}
