//-------------------------------------------------
// AMBIENT MEDIUM  (docs/material-system.md §5)
// open air as a scattering medium: fog, god rays, halos.
//
// only does anything when the scene sets `ambient:`. the fog is then the
// medium of open air, which is what path.medium holds while a ray is
// outside every object.
//
// called by stepForward with the distance to the next surface. the ray
// flies a random distance: if that is shorter than the way to the surface
// it scatters there and we march again. returns the distance of the last
// leg, with the ray moved to where that leg starts.
//-------------------------------------------------


float ambientTransport(inout Path path, float distance){

#ifndef SCENE_AMBIENT_MEDIUM
    return distance;   //no fog
#else

    for(int leg = 0; leg < 64; leg++){
        //inside an object there is no fog
        if(regionAt(path.tv.pos) != ID_NONE){ return distance; }

        float flight = randomExponential(path.medium.mfp);
        if(flight >= distance){ break; }        //reached the surface first

        //scatter: move there, picking up absorption + glow
        flow(path.tv, flight);
        path.pixel += path.light * path.medium.emit * flight;
        path.light *= exp(-path.medium.absorb * flight);

        float blur = path.medium.blur*path.medium.blur;
        path.tv = vNormalize(mix(path.tv, randomVector(path.tv.pos), blur));

        roulette(path);
        if(!path.keepGoing){ return 0.; }

        //march the new direction to the next surface
        distance = raytrace( path.tv, maxDist );
        distance = raymarch( path.tv, distance );
    }

    //the last leg picks up its color in updateFromVolume, like any segment

    return distance;
#endif

}
