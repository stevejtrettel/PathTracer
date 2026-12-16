// Give long paths a few extra chances to find light, especially in glass.
// Roulette compensates surviving paths for the lower survival probability.
const int   RR_TAIL_LEN = 12;
const float RR_TAIL     = 0.75;

vec3 pathTrace(Path path, out float firstHit){
    firstHit = 0.;

    for(int bounce = 0; bounce < maxBounces + RR_TAIL_LEN; ++bounce){
        stepForward(path, bounce == 0);
        if(!path.keepGoing) break;

        if(path.hit.isSky){
            path.radiance += path.throughput * getSky(path.ray.dir);
            break;
        }
        if(bounce == 0) firstHit = path.distance;

        // Collect the surface's own light before the bounce changes the weight.
        emitFromSurface(path);
        float survivalScale = bounce < maxBounces ? 1. : RR_TAIL;
        scatter(path, survivalScale);
        if(!path.keepGoing) break;
    }

    return path.radiance;
}
