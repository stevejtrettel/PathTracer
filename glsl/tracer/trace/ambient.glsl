// Follow straight flights through fog. Each scatter starts a new leg.
// Leave the last leg to stepForward and return its length.
float ambientTransport(inout Path path, float dist, inout int environment){
#ifdef SCENE_AMBIENT_MEDIUM
    // Air can absorb or emit light without scattering it.
    if(path.medium.meanFreePath <= 0.) return dist;

    for(int leg = 0; leg < 64; leg++){
        if(regionAt(path.ray.pos) != ID_NONE) break;

        float flight = randomExponential(path.medium.meanFreePath);
        if(flight >= dist) break;  // reached the surface first

        flow(path.ray, flight);
        applyMedium(path, flight);
        path.ray.dir = blurDirection(path.ray.dir, randomUnitVec3(), path.medium.scatter);

        roulette(path);
        if(!path.keepGoing) return 0.;

        dist = raytrace(path.ray, environment, false);
    }
#endif
    return dist;
}
