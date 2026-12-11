// A random walk through wax, jade, milk, ... until the next surface.
// The scene supplies insideOf(region, point) for each scattering solid.
#ifdef SCENE_SUBSURFACE

//The ray starts inside and the proposed flight ends outside.
//Bisect the flight, keeping the last point on the inside.
float distanceToBoundary(Ray ray, float dist, int region){
    float a = 0.;
    float b = dist;

    for(int i = 0; i < 16; i++){
        float mid = (a + b)/2.;
        vec3 p = ray.pos + mid*ray.dir;
        if(insideOf(region, p)) a = mid;
        else b = mid;
    }
    return a;
}


void mediumWalk(inout Path path){
    Medium medium = path.medium;
    path.distance = 0.;
    path.dat.isSky = false;

    for(int i = 0; i < 1000; i++){
        float dist = randomExponential(medium.meanFreePath);
        vec3 next = path.ray.pos + dist*path.ray.dir;

        //Travel to the next particle, or to the surface if it comes first.
        bool hitSurface = !insideOf(path.region, next);
        if(hitSurface) dist = distanceToBoundary(path.ray, dist, path.region);

        applyMedium(path, dist);
        path.distance += dist;

        if(hitSurface){
            //Stay just inside so we can read the surface from this side.
            flow(path.ray, max(0., dist - GEO_EPS/2.));
            return;
        }

        path.ray.pos = next;
        roulette(path);
        if(!path.keepGoing) return;

        path.ray.dir = blurDirection(path.ray.dir, randomUnitVec3(), medium.scatter);
    }

    //Safety limit for a ray trapped in the interior.
    path.keepGoing = false;
}

#endif
