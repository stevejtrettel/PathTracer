// Shapes in the Poincaré ball. Clip each one to |p| <= cutRadius < 1.
// Leave a margin beyond the cut to evaluate both fields there. Returning
// just the cutoff at its zero would draw a spurious sphere.

float hypBallDistance(vec3 p, vec3 center, float radius, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    return max(cut, hypToEuclidean(p, hypDistance(p, center) - radius));
}

float hypTubeDistance(vec3 p, vec3 a, vec3 b, float radius, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    float d = hypGeodesicDistance(p, a, b) - radius;
    return max(cut, hypToEuclidean(p, d));
}

float hypCapsuleDistance(vec3 p, vec3 a, vec3 b, float radius, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    float d = hypSegmentDistance(p, a, b) - radius;
    return max(cut, hypToEuclidean(p, d));
}

float hypIdealTubeDistance(vec3 p, vec3 u, vec3 v, float radius, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    float d = hypIdealLineDistance(p, normalize(u), normalize(v)) - radius;
    return max(cut, hypToEuclidean(p, d));
}

float horoballDistance(vec3 p, vec3 direction, float depth, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    float d = hypHorosphereDistance(p, normalize(direction), depth);
    return max(cut, hypToEuclidean(p, d));
}

float hypHalfSpaceDistance(vec3 p, vec3 direction, float offset, float cutRadius){
    float cut = length(p) - cutRadius;
    if(cut > 0.5*(1.0 - cutRadius)) return cut;
    float d = hypPlaneDistance(p, hypPlane(direction, offset));
    return max(cut, hypToEuclidean(p, d));
}
