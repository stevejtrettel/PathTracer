// Shift the same cube fold in all five views. The slider measures
// a fraction of a two-unit cell, with no shift at its midpoint.
float gasketField(vec3 p, float r2, float foldOffset){
    float scale = 1.0;
    opInvert(p, scale, 3.0);
    p += 3.0;
    float shift = 2.0*(foldOffset - 0.5);
    apollonianOrbit(p, scale, r2, shift);
    return (apollonianAxes(p) + 0.2)/scale;
}

// The open views limit long steps near the inversion pole.
float carvedGasketDistance(vec3 p, float r2, float foldOffset, float width){
    float gap = gasketField(p, r2, foldOffset) - width;
    return min(0.25*length(p), 0.18*gap);
}

// The portrait and glass views take a spherical section of the same field.
float clippedGasketBound(vec3 p){
    return length(p) - 1.0;
}

float clippedGasketDistance(vec3 p, float r2, float foldOffset, float width, float stepScale){
    float gap = gasketField(p, r2, foldOffset) - width;
    return max(clippedGasketBound(p), stepScale*gap);
}
