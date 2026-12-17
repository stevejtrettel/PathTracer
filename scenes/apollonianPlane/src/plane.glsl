// All four projected circles have positive bends. Each replacement
// inherits its slot's colour, so tangent tiles have different colours.
PackingCircle mosaicDiskData(vec3 q, mat4 seed, int steps){
    return descartesNearest(vec3(q.xy, 0), seed, steps, 1.0);
}

float mosaicHeight(float radius, float rise){
    return min(rise, 0.32*radius);
}

float mosaicDistance(vec3 p, mat4 seed, int steps, float rise){
    if(p.z > rise + 0.02) return p.z - rise;
    PackingCircle disk = mosaicDiskData(p, seed, steps);
    // Leave fine gaps flat and bevel each edge at slope 2. The factor
    // 0.44 is just below 1/sqrt(1 + slope²).
    float height = 0.0;
    if(disk.radius >= 0.002){
        float inset = min(0.004, 0.09*disk.radius);
        height = clamp(2.0*(-disk.gap - inset), 0.0, mosaicHeight(disk.radius, rise));
    }
    return 0.44*(p.z - height);
}
