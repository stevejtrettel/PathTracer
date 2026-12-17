// ROULETTE
// Dim paths are less likely to continue. A path that survives with
// probability p carries 1/p times the light, so the average stays the same.

void roulette(inout Path path, float scale){
    if(!path.useRoulette) return;
    // Past maxBounces, scale lowers the chance of survival even for bright paths.
    float p = scale * min(maxComponent(path.throughput), 1.);

    // The draw is in [0, 1). At p = 0 even a draw of zero ends the path.
    if(randomFloat() >= p){
        path.keepGoing = false;
        return;
    }
    path.throughput /= p;
}

void roulette(inout Path path){ roulette(path, 1.); }
