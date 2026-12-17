// Combine two distances, or thicken one.
// A hard union is min() and a hard intersection is max(), so they need no
// operator. The smooth blends use smin and smax from the tracer's math.

// Smooth union: min(a, b) with a blend of radius k.
float opSmoothUnion(float a, float b, float k){
    return smin(a, b, k);
}

// Smooth intersection: max(a, b) with a blend of radius k.
float opSmoothIntersect(float a, float b, float k){
    return smax(a, b, k);
}

// Subtraction: a with b removed.
float opSubtract(float a, float b){
    return max(a, -b);
}

// Smooth subtraction: the same, with a blend of radius k.
float opSmoothSubtract(float a, float b, float k){
    return smax(a, -b, k);
}

// Onion: keep a shell of half-width thickness around the surface.
// On a solid this hollows it out.
float opOnion(float d, float thickness){
    return abs(d) - thickness;
}
