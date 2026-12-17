// A random walk through wax, jade, milk, ... until the next surface.
#ifdef SCENE_SUBSURFACE

// We trust the normal push to start the walk inside the solid. It can
// jump through a thin wall or fall short if the surface estimate is off.
void mediumWalk(inout Path path){
    Medium medium = path.medium;
    path.distance = 0.;
    path.hit.isSky = false;

    for(int i = 0; i < 1000; i++){
        float dist = randomExponential(medium.meanFreePath);
        bool hitSurface = firstBoundary(path.ray, path.region, dist);

        applyMedium(path, dist);
        path.distance += dist;

        if(hitSurface){
            landOnSurface(path, dist, GEO_EPS/2.);
            return;
        }

        flow(path.ray, dist);
        roulette(path);
        if(!path.keepGoing) return;

        path.ray.dir = blurDirection(path.ray.dir, randomUnitVec3(), medium.scatter);
    }

    // Safety limit for a ray trapped in the interior.
    path.keepGoing = false;
}

#endif
