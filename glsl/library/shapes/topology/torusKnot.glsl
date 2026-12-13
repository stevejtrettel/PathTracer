//----------------------------------------------------------------------------
// Torus knots. Wind 'turns' times about y and 'twists' times
// around the tube. The trefoil is (2, 3). A shared factor > 1 gives a link.
// R and r are the major and minor radii of the torus, R > r > 0.
// Shorten the march steps to allow for the twists.
//----------------------------------------------------------------------------

struct KnotSection {
    vec2 offset;   // coordinates in the disk
    float angle;   // angle around the y axis
};

// The two circles of the torus in the 3-sphere give us an angle and a disk.
// Undo the winding, then fold all the strands onto the one along +x.
KnotSection torusKnot_section(vec3 p, float R, float r, int turns, int twists, float h){
    float rho = length(p.xz);
    float angle = rho > 0.0 ? atan(p.z, p.x) : 0.0;
    float k = float(twists)/float(turns);
    float s = sqrt(R*R - r*r);

    // Inverse stereographic coordinates with a correction for tube radius h.
    vec2 q = vec2(0.5*(dot(p,p) - s*s - h*h), s*p.y);
    q = rot2(k*angle)*q;
    q = opRadialZ(vec3(q, 0.0), float(turns)).xy;
    q.x -= r*rho;

    // The two axes stretch differently. Undo that to first order.
    q /= vec2(R, length(vec2(s, k*r)));
    return KnotSection(q, angle);
}

float torusKnotDistance(vec3 p, float ringRadius, float orbitRadius, int turns, int twists,
                        float tubeRadius){
    KnotSection cut = torusKnot_section(p, ringRadius, orbitRadius, turns, twists, tubeRadius);
    return 0.28*sdCircle2D(cut.offset, tubeRadius);
}

// Sweep a line segment with rounded ends. Count half turns per lap about y.
float ribbonKnotDistance(vec3 p, float ringRadius, float orbitRadius, int turns, int twists,
                         float halfWidth, float thickness, int halfTwists){
    KnotSection cut = torusKnot_section(p, ringRadius, orbitRadius, turns, twists, halfWidth);
    vec2 q = rot2(0.5*float(halfTwists)*cut.angle)*cut.offset;
    q.x -= clamp(q.x, -halfWidth, halfWidth);
    return 0.22*(length(q) - thickness);
}

// Replace the disk by a ring of wires. Each lap advances the ring by an
// integer number of wire spacings so the section joins up across the seam.
float cabledKnotDistance(vec3 p, float ringRadius, float orbitRadius, int turns, int twists,
                         float bundleRadius, float wireRadius, int wires, int advance){
    KnotSection cut = torusKnot_section(p, ringRadius, orbitRadius, turns, twists, bundleRadius);
    float spin = float(advance)/float(wires);

    vec2 q = rot2(spin*cut.angle)*cut.offset;
    q = opRadialZ(vec3(q, 0.0), float(wires)).xy;
    q.x -= bundleRadius;
    return 0.20*sdCircle2D(q, wireRadius);
}

// Outside this sphere the quadratic coordinates grow too fast to march.
float torusKnotBound(vec3 p, float ringRadius, float orbitRadius, int turns, int twists,
                     float tubeRadius){
    float stretch = max(1.0, abs(float(twists)/float(turns)));
    return length(p) - (ringRadius + orbitRadius + stretch*tubeRadius);
}

float ribbonKnotBound(vec3 p, float ringRadius, float orbitRadius, int turns, int twists,
                      float halfWidth, float thickness){
    return torusKnotBound(p, ringRadius, orbitRadius, turns, twists, halfWidth + thickness);
}

float cabledKnotBound(vec3 p, float ringRadius, float orbitRadius, int turns, int twists,
                      float bundleRadius, float wireRadius){
    return torusKnotBound(p, ringRadius, orbitRadius, turns, twists, bundleRadius + wireRadius);
}
