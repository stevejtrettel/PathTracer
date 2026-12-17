// Tilt zero cuts four off-axis spheres and both concentric ones
// through their centers when offset is zero.
float sectionPlane(vec3 p, float offset, float tilt){
    return dot(p, normalize(vec3(0.32*tilt, tilt, 1.))) - offset;
}

float nestedGlassDistance(vec3 p, int generations, float offset, float tilt, float wall, float rim){
    float z = sectionPlane(p, offset, tilt);
    if(z > 0.03) return z;
    float d = nestedMirrors(p, generations);
    // Leave a small clearance between glass and the metal edging.
    float glassD = max(d - wall, z);
    return rim > 0. ? max(glassD, (rim + 0.0002 - length(vec2(d, z)))*0.70710678) : glassD;
}

float nestedRimsDistance(vec3 p, int generations, float offset, float tilt, float rim){
    if(rim <= 0.) return 1e4;
    float z = sectionPlane(p, offset, tilt);
    if(abs(z) > 0.03) return abs(z) - rim;
    return (length(vec2(nestedMirrors(p, generations), z)) - rim)*0.70710678;
}
