// A thin hemispherical shell with sixteen flutes fading toward the foot.
float flutedBowlDistance(vec3 p, float wall){
    float r = length(p.xz);
    float angle = r > 0. ? atan(p.z, p.x) : 0.;
    float flute = 0.038*cos(16.*angle)*smoothstep(0.18, 1., r);
    float shell = abs(length(p) - 1. - flute) - 0.5*wall;
    // Round the cut at the lip.
    float bevel = 0.42*wall;
    vec2 cut = vec2(shell, p.y + 0.08) + bevel;
    float bowl = length(max(cut, 0.)) + min(max(cut.x, cut.y), 0.) - bevel;
    float foot = length(vec2(r - 0.36, p.y + 1.007)) - 0.078;
    return 0.62*min(bowl, foot);
}
