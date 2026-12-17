float carvedGasketDistance(vec3 p, float foldOffset, float width){
    float r = length(p);
    float scale = 1.0;
    opInvert(p, scale, 3.0);
    p += 3.0;

    // The slider measures a fraction of a cell, centred at 1/2.
    float shift = 2.0 * (foldOffset - 0.5);
    apollonianOrbit(p, scale, 6.0 - 2.0 * sqrt(5.0), shift);

    float d = (apollonianAxes(p) + 0.2) / scale;
    // Limit long steps near the inversion pole in folded space.
    float stepSize = 0.18 * (d - width);
    return min(0.25 * r, stepSize);
}
