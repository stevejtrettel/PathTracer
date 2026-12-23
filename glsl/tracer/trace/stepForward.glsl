// Travel to the next surface or the sky. Each leg picks up absorption
// and emission exactly once, even when a particle changes the direction.
void stepForward(inout Path path, bool primary){
#ifdef SCENE_SUBSURFACE
    if(inScatteringMedium(path)){
        mediumWalk(path);
        return;
    }
#endif

#ifdef SCENE_HAS_MEDIA
    // A varying index of refraction bends the path.
    if(isMedium(path.region)){
        odeMarch(path);
        if(!path.keepGoing) return;

        applyMedium(path, path.distance);
        if(!path.hit.isSky) readSurface(path, path.ray.pos);
        return;
    }
#endif

    // Straight rays may scatter in fog. Finish the last leg here.
    int environment;
    MarchResult result = raytrace(path.ray, environment, primary);
    ambientTransport(path, result, environment);
    if(result.status == MARCH_EXHAUSTED) path.keepGoing = false;
    if(!path.keepGoing) return;

    float dist = result.distance;
    path.distance = dist;
    path.hit.isSky = dist >= maxDist;
    applyMedium(path, dist);
    if(path.hit.isSky) flow(path.ray, dist);
#ifdef SCENE_ENVIRONMENT
    else if(environment != ID_NONE) landOnEnvironment(path, dist, environment);
#endif
    else landOnSurface(path, dist, GEO_EPS);
}
