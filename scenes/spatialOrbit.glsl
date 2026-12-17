// The mirror spheres as (center, radius). The names in capitals are filled
// in by spatialOrbit.js.
const int countMirrors = MIRROR_COUNT;
const vec4 mirrors3D[MIRROR_COUNT] = vec4[MIRROR_COUNT](MIRROR_DATA);

// RING_DATA

// Invert p in its nearest mirror, up to depth times. Every mirror except
// the one just used holds a disjoint child. Keep the nearest child and
// the distance to its nearest sibling before inverting.
vec2 spatialPath(vec3 p, int depth, float size RING_ARG){
    float scale = 1., curvature = 0., cap = 1e8;
    int prev = -1;
    bool accent = false;
    for(int i = 0; i <= depth; i++){
        float d = 1e10, sibling = 1e10;
        int index = 0;
        for(int j = 0; j < MAIN_COUNT; j++){
            if(j == prev) continue;
            float gap = length(p - mirrors3D[j].xyz) - size*mirrors3D[j].w;
            if(gap < d){
                sibling = d;
                d = gap;
                index = j;
            } else sibling = min(sibling, gap);
        }
#if RING_SIZE > 0
        for(int j = 0; j < MAIN_COUNT; j++){
            if(length(p - ringBounds[j].xyz) - ringBounds[j].w >= sibling) continue;
            for(int k = 0; k < rings; k++){
                int m = MAIN_COUNT + j*RING_SIZE + k*RING_SIZE/rings;
                if(m == prev) continue;
                float gap = length(p - mirrors3D[m].xyz) - size*mirrors3D[m].w;
                if(gap < d){
                    sibling = d;
                    d = gap;
                    index = m;
                } else sibling = min(sibling, gap);
            }
        }
#endif
        accent = accent || (MARK_LETTER);
        // An inversion multiplies distance between x and y by
        // r²/(|x-c| |y-c|). The triangle inequality gives this bound.
        float dist = d/(scale + curvature*abs(d));
        if(i == depth) return vec2(min(cap, dist), float(accent));
        if(d > 0.012) return vec2(min(cap, dist), 0.);
        cap = min(cap, sibling/(scale + curvature*sibling));
        vec3 c = mirrors3D[index].xyz;
        float r = size*mirrors3D[index].w;
        // Before inversion every child lies within 3 units of c.
        float hole = r*r/3. - length(p - c);
        if(hole > 0.0003) return vec2(min(cap, hole/(scale + curvature*hole)), 0.);
        float inv = 1./length(p - c);
        curvature += scale*inv;
        float k = r*r*inv*inv;
        p = c + k*(p - c);
        scale *= k;
        prev = index;
    }
    return vec2(1., 0.);
}

float spatialDistance(vec3 p, int depth, float size RING_ARG){
    return spatialPath(p, depth, size RING_PASS).x;
}

int spatialPartData(vec3 p, int depth, float size RING_ARG){
    return int(spatialPath(p, depth, size RING_PASS).y);
}
