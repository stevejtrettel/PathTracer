// An infinite rectangular lattice with a cell centered at the origin.
// Fold to the nearest vertex. The three lines through it give the
// nearest edge in each direction. A zero radius omits that part.
const int LATTICE_EDGE = 0;
const int LATTICE_VERTEX = 1;

vec2 latticeParts(vec3 p, vec3 spacing, float wire, float bead){
    p = opRep(p + 0.5 * spacing, spacing);
    float edge = min(length(p.xy), min(length(p.yz), length(p.zx)));
    return vec2(wire > 0.0 ? edge - wire : 1e20,
                bead > 0.0 ? length(p) - bead : 1e20);
}

float latticeDistance(vec3 p, vec3 spacing, float wire, float bead){
    vec2 d = latticeParts(p, spacing, wire, bead);
    return min(d.x, d.y);
}

int latticePartData(vec3 q, vec3 spacing, float wire, float bead){
    vec2 d = latticeParts(q, spacing, wire, bead);
    return d.y < d.x ? LATTICE_VERTEX : LATTICE_EDGE;
}
