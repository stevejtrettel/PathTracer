//Travel to the next surface or the sky. Each leg picks up absorption
//and emission exactly once, even when a particle changes the direction.
void stepForward(inout Path path){

#ifdef SCENE_SUBSURFACE
    if(inScatteringMedium(path)){
        mediumWalk(path);
    }
    else
#endif
    if(isMedium(path.region)){
        //A varying index of refraction bends the path.
        odeMarch(path);
        if(!path.keepGoing) return;
        applyMedium(path, path.distance);
    }
    else{
        //Trace a straight ray up to the nearest surface.
        float dist = raytrace(path.ray, maxDist);
        dist = raymarch(path.ray, dist);
        dist = ambientTransport(path, dist);
        if(!path.keepGoing) return;

        flow(path.ray, dist);
        applyMedium(path, dist);
        path.distance = dist;
        path.dat.isSky = (dist > maxDist - 0.1);
    }

    if(path.keepGoing && !path.dat.isSky) setData_Scene(path);
}
