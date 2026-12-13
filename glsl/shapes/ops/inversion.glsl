// Inversion in the sphere |p|² = r². The same factor that multiplies
// p also multiplies every infinitesimal length, in every direction.
void opInvert(inout vec3 p, inout float scale, float r2){
    float k = r2 / max(dot(p,p), 1e-20);
    p *= k;
    scale *= k;
}

// Unit inversion is its own inverse.
vec3 opInvert(vec3 p){
    return p / max(dot(p,p), 1e-20);
}

// Pull back a step of radius |d| about the inverted point. Its nearest
// boundary lies along the ray toward the origin, at r / (1 + r |d|).
float opInvertDistance(vec3 p, float d){
    float r = length(p);
    return d * r * r / (1.0 + r * abs(d));
}
