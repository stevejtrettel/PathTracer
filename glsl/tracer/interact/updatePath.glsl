//-------------------------------------------------
// UPDATING THE PATH COLOR
// Light collected along a segment and at its endpoint.
//-------------------------------------------------


//Integrate emit * exp(-absorb * t) along the ray.
vec3 volumeEmission(vec3 emit, vec3 absorb, float dist){
    vec3 x = absorb * dist;  //optical depth
    const vec3 threshold = vec3(0.001);

    //Near zero, subtracting exp(-x) from 1 loses precision.
    //Use the Taylor expansion for just those channels.
    vec3 taylor = 1. - x/2.;
    vec3 exact = (1. - exp(-x)) / max(x, threshold);

    return emit * dist * mix(taylor, exact, greaterThanEqual(x, threshold));
}


void applyMedium(inout Path path, float dist){
    vec3 emit = path.medium.emit;
    vec3 absorb = path.medium.absorb;

    //Collect the light emitted along this segment.
    if(emit != vec3(0.)){
        path.pixel += path.light * volumeEmission(emit, absorb, dist);
    }

    //Light from farther away travels through the whole segment.
    path.light *= exp(-absorb * dist);
}


//light given off by the surface just hit. added before scatter(), so the
//scatter cannot change what the surface itself sends toward us.
void emitFromSurface(inout Path path){
    if(path.dat.render){
        path.pixel += path.light * path.dat.surf.emit;
    }
}
