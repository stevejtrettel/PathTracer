//-------------------------------------------------
// PATH-TRACING
// this is the main path tracing loop
//-------------------------------------------------


//past maxBounces a path is not cut off: it runs up to RR_TAIL_LEN more
//bounces, surviving each with probability RR_TAIL (and boosted to match).
//cutting it off would throw away the light deep glass paths still carry.
const int   RR_TAIL_LEN = 12;
const float RR_TAIL     = 0.75;


vec3 pathTrace(Path path, out float firstHit){
    firstHit = 0.;

    for (int bounceIndex = 0; bounceIndex < maxBounces + RR_TAIL_LEN; ++bounceIndex)
    {
        //move forward until the next intersection, update LocalData
        stepForward(path);
        if(bounceIndex == 0 && path.keepGoing && !path.dat.isSky){
            firstHit = path.distance;
        }

        //pick up color from traveling through the medium we were just in.
        applyMedium(path, path.distance);

        // if you hit the sky: stop
        //(no surface data was set, so do not scatter off of it)
        updateFromSky(path);
        if(!path.keepGoing){ break; }

        //light emitted by the surface we landed on
        emitFromSurface(path);

        //scatter the path off in a new direction
        scatter(path);

#ifdef SCENE_SUBSURFACE
        if(path.subSurface){
            //we entered an interior that scatters: walk through it.
            //the walk leaves the ray just outside, with its color picked up
            mediumWalk(path);
        }
        else{
            //pick up any color from the reflection off surface
            updateFromSurface(path);
        }
#else
        updateFromSurface(path);
#endif

        //probabilistically kill rays; past maxBounces, wind the path down
        roulette(path, bounceIndex < maxBounces ? 1. : RR_TAIL);
        if(!path.keepGoing){ break; }

        //a diffuse bounce may be re-aimed at a light (aimLights.glsl)
        aimAtLights(path);

    }

    return path.pixel;

}
