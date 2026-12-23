// Follow straight flights through fog. Each scatter starts a new leg.
// Leave the last leg to stepForward to resolve.
void ambientTransport(inout Path path, inout MarchResult result, inout int environment){
#ifdef SCENE_AMBIENT_MEDIUM
    // Air can absorb or emit light without scattering it.
    if(path.medium.meanFreePath <= 0.) return;

    for(int leg = 0; leg < 64; leg++){
        if(result.status == MARCH_EXHAUSTED) break;
        if(regionAt(path.ray.pos) != ID_NONE) break;

        float flight = randomExponential(path.medium.meanFreePath);
        if(flight >= result.distance) break;  // reached the surface first

        flow(path.ray, flight);
        applyMedium(path, flight);
        path.ray.dir = blurDirection(path.ray.dir, randomUnitVec3(), path.medium.scatter);

        roulette(path);
        if(!path.keepGoing) return;

        result = raytrace(path.ray, environment, false);
    }
#endif
}
