// Strands of colored glass inside a marble of radius 0.5, lying along z.
// A marble is cut from a twisted cane, so every strand winds round the axis
// and is drawn in to a point at each pole.
//
// At the middle of the marble each strand sits `radius` from the axis and
// measures `size` across: half its thickness, then half its width.
float swirlDistance(vec3 p, float strands, float radius, vec2 size, float turns){
    // How far the cane has been drawn in at this height: 1 at the middle.
    float neck = max(cos(PI*clamp(p.z, -0.5, 0.5)), 0.05);
    vec2 across = p.xy/neck;

    // Unwind the twist, then fold every strand onto the first.
    float angle = atan(across.y, across.x) - 2.0*PI*turns*p.z;
    float sector = 2.0*PI/strands;
    angle -= sector*floor(angle/sector + 0.5);

    float r = length(across);
    vec2 d = abs(vec2(r - radius, r*angle)) - size;
    float strand = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);

    // The twist and the taper both stretch distances, so step short.
    return 0.3*max(neck*strand, abs(p.z) - 0.47);
}

float swirlBound(vec3 p){
    return length(p) - 0.49;
}
