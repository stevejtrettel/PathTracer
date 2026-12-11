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

    for(int bounceIndex = 0; bounceIndex < maxBounces + RR_TAIL_LEN; ++bounceIndex){
        stepForward(path);
        if(!path.keepGoing) break;

        if(path.dat.isSky){
            path.pixel += path.light * getSky(path.ray.dir);
            break;
        }
        if(bounceIndex == 0) firstHit = path.distance;

        //Every surface, including the far side of a scattering medium.
        emitFromSurface(path);
        float survivalScale = bounceIndex < maxBounces ? 1. : RR_TAIL;
        scatter(path, survivalScale);
        if(!path.keepGoing) break;
    }

    return path.pixel;
}
