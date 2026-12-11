//-------------------------------------------------
// UPDATING THE PATH COLOR
// after each bounce these pick up color/attenuation from the medium
// just traversed, the surface just hit, or the sky. Called from
// pathTrace() in trace/pathTrace.glsl.
//-------------------------------------------------


//glow and Beer's law absorption picked up over a segment of length `dist`
//in the current medium (used by pathTrace, mediumWalk, and ambientTransport).
void applyMedium(inout Path path, float dist){

    //a glowing medium adds light all along the segment, each bit of it
    //dimmed by the absorption between there and here:
    //e(1-exp(-s d))/s, which is e*d when there is no absorption
    if(length(path.medium.emit) > 0.0001){
        vec3 s = path.medium.absorb;
        vec3 e = path.medium.emit;
        vec3 glow = mix(e*dist, e*(1. - exp(-s*dist))/max(s, vec3(1e-6)), step(vec3(1e-6), s));
        path.pixel += path.light * glow;
    }

    vec3 beersLaw = path.medium.absorb * dist;
    if(length(beersLaw) > 0.0001){
        path.light *= exp(-beersLaw);
    }
}


//light given off by the surface just hit. added before scatter(), so the
//scatter cannot change what the surface itself sends toward us.
void emitFromSurface(inout Path path){
    if(path.dat.render && length(path.dat.surf.emit)>0.001){
        path.pixel += path.light * path.dat.surf.emit;
    }
}


void updateFromSurface(inout Path path){
    //pick up the tint of whichever event scatter() chose:
    //specular on reflection (type 2), diffuse on diffuse or transmission
    if(path.dat.render){
        path.light *= (path.type == 2) ? path.dat.surf.specular : path.dat.surf.diffuse;
    }
}



void updateFromSky(inout Path path){
    if(path.dat.isSky){
        vec3 skyColor = getSky(path.ray.dir);
        path.pixel += path.light*skyColor;
        path.keepGoing = false;
    }
}
