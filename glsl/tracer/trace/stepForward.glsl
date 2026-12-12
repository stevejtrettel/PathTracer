// Travel to the next surface or the sky. Each leg picks up absorption
// and emission exactly once, even when a particle changes the direction.
void stepForward(inout Path path){
#ifdef SCENE_SUBSURFACE
    if(inScatteringMedium(path)){
        mediumWalk(path);
        return;
    }
#endif

    // A varying index of refraction bends the path.
    if(isMedium(path.region)){
        odeMarch(path);
        if(!path.keepGoing) return;

        applyMedium(path, path.distance);
        if(!path.hit.isSky) readSurface(path, path.ray.pos);
        return;
    }

    // Straight rays may scatter in fog. Finish the last leg here.
    float dist = raytrace(path.ray);
    dist = ambientTransport(path, dist);
    if(!path.keepGoing) return;

    path.distance = dist;
    path.hit.isSky = dist >= maxDist;
    applyMedium(path, dist);
    if(path.hit.isSky) flow(path.ray, dist);
    else landOnSurface(path, dist, GEO_EPS);
}
