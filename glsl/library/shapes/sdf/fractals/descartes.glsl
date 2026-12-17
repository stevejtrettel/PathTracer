// Draw the circles from math/descartes.glsl as a plate or as pearls.
// Materials use the footprint on the packing plane in either case.
PackingCircle descartesPackingData(vec3 q, mat4 seed, int steps, float bendScale){
    return descartesNearest(vec3(q.xy,0),seed,steps,bendScale);
}

// A thin plate painted with the packing, or the spheres themselves.
// For a strip, extent is the half-length of the visible window.
float descartesBound(vec3 p, mat4 seed, float depth, float extent, bool pearls){
    bool strip = seed[0].w == 0.0;
    if(pearls){
        if(strip) return max(abs(p.x)-extent, length(p.yz)-1.0);
        return length(p)-1.0;
    }
    float edge = strip ? max(abs(p.x)-extent, abs(p.y)-1.0) : length(p.xy)-1.0;
    return max(edge, abs(p.z)-depth);
}

float descartesDistance(vec3 p, mat4 seed, int steps, float bendScale, bool pearls, float depth, float extent){
    if(!pearls) return descartesBound(p, seed, depth, extent, pearls);
    float gap = 0.52*descartesNearest(p, seed, steps, bendScale).gap;
    return seed[0].w == 0.0 ? max(abs(p.x)-extent, gap) : gap;
}
