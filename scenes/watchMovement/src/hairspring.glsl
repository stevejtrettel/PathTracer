// A flat spiral spring in the xz plane. One strip winds outward from the
// inner radius to the outer, moving out by pitch on every turn.
float hairspringDistance(vec3 p, float inner, float outer, float pitch, float width, float height){
    float r = length(p.xz);
    float turns = atan(p.z, p.x)/(2.0*PI);

    // On the spiral, (r - inner)/pitch - turns is a whole number. How far
    // it is from one, times the pitch, is the distance to the nearest coil.
    float offset = (r - inner)/pitch - turns;
    float coil = abs(offset - round(offset))*pitch;

    float strip = max(coil - 0.5*width, max(inner - r, r - outer));
    return 0.9*max(strip, abs(p.y) - 0.5*height);
}

float hairspringBound(vec3 p, float outer, float height){
    return cylinderSlab(p, outer + 0.01, 0.5*height + 0.01);
}
