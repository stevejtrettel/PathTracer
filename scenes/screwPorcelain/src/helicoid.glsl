// Signed axial displacement of the perpendicular foot in the ball.
float axialPosition(vec3 p) {
    return atanh(clamp(2.*p.x/(1. + dot(p, p)), -0.999999, 0.999999));
}

float spiralDistance(vec3 p, float twist) {
    float cut = length(p) - 0.987;
    if (cut > 0.0001) return cut;
    float phase = twist*axialPosition(p);
    float sheet = dot(p.yz, vec2(-sin(phase), cos(phase)));
    // |p.yz| times the gradient of the axial position is at most one.
    return 0.96*sheet/(1. + twist);
}
