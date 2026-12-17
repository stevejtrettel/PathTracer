// An ideal octahedron with vertices at the six coordinate directions.
// Give each edge a tube and each ideal vertex a horoball. A translation
// of the whole figure changes the Euclidean sizes of both decorations.

const int OCT_EDGE = 0;
const int OCT_HOROBALL = 1;

vec2 idealOctahedronParts(vec3 p, vec3 center, float tubeRadius, float depth){
    // Undo the hyperbolic motion. Sort into x >= y >= z >= 0 so the
    // nearest vertex is +x and the nearest edge joins +x to +y.
    vec3 q = abs(hypTranslate(p, -center));
    if(q.x < q.y) q.xy = q.yx;
    if(q.y < q.z) q.yz = q.zy;
    if(q.x < q.y) q.xy = q.yx;

    // The edge is the intersection of z = 0 and the mirror sphere
    // centered at (1,1,0) of radius 1. These planes are perpendicular.
    float edge = hypEdgeDistance(q, vec4(0,0,1,0), vec4(1,1,0,1));
    float cap = hypHorosphereDistance(q, vec3(1,0,0), depth);
    return vec2(edge - tubeRadius, cap);
}

float idealOctahedronDistance(vec3 p, vec3 center, float tubeRadius, float depth, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    vec2 d = idealOctahedronParts(p, center, tubeRadius, depth);
    return max(cut, hypToEuclidean(p, min(d.x, d.y)));
}

int idealOctahedronPartData(vec3 q, vec3 center, float tubeRadius, float depth){
    vec2 d = idealOctahedronParts(q, center, tubeRadius, depth);
    return d.x < d.y ? OCT_EDGE : OCT_HOROBALL;
}

float idealOctahedronBound(vec3 p, float cutRadius){
    return length(p) - cutRadius;
}
