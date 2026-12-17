float carvedGasketDistance(vec3 p, float foldOffset, float width){
    float ball = length(p) - 1.0;
    float scale = 1.0;
    opInvert(p, scale, 3.0);
    p += 3.0;

    // The slider measures a fraction of a cell, centred at 1/2.
    float shift = 2.0 * (foldOffset - 0.5);
    apollonianOrbit(p, scale, 1.5, shift);

    float d = (apollonianAxes(p) + 0.2) / scale;
    return max(ball, 0.18 * (d-width));
}

float carvedGasketBound(vec3 p){
    return length(p) - 1.0;
}
