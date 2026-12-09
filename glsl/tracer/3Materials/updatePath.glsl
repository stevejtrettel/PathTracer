//-------------------------------------------------
// UPDATING THE PATH COLOR
// after each bounce these pick up color/attenuation from the medium
// just traversed, the surface just hit, or the sky. Called from
// pathTrace() in 6Trace/pathTrace.glsl.
//-------------------------------------------------


void updateFromVolume(inout Path path){

    //a glowing medium adds light all along the segment, each bit of it
    //dimmed by the absorption between there and here:
    //e(1-exp(-s d))/s, which is e*d when there is no absorption
    if(length(path.medium.emit)>0.0001){
        vec3 s = path.medium.absorb;
        vec3 e = path.medium.emit;
        vec3 glow = mix(e*path.distance, e*(1.-exp(-s*path.distance))/max(s, vec3(1e-6)), step(vec3(1e-6), s));
        path.pixel += path.light * glow;
    }

    vec3 beersLaw = path.medium.absorb*path.distance;

    if(length(beersLaw)>0.0001){
        path.light *= exp( -beersLaw );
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

    //only do this if we are actually rendering the material
    if(path.dat.render){

        //pick up the tint of whichever event scatter() chose
        if (path.type == 1){
            path.light *=  path.dat.surf.diffuse;
        }
        if (path.type == 2){
            path.light *=  path.dat.surf.specular;
        }
        if (path.type == 3){
            path.light *=  path.dat.surf.transmitTint;
        }

    }

}



void updateFromSky(inout Path path){
    if(path.dat.isSky){
        vec3 skyColor = getSky(path.tv.dir);
        path.pixel += path.light*skyColor;
        path.keepGoing = false;
    }
}



void roulette(inout Path path, float scale){

    // As the light left gets smaller, the ray is more likely to get terminated early.
    // Survivors have their value boosted to make up for fewer samples being in the average.

    // scale (0,1] lowers the chance of survival further (pathTrace uses it
    // past maxBounces). the chance is never more than 1.
    // rrWeight is the weight from aiming at a light, which is left out.
    float p = scale * min(LInf_Norm(path.light) / path.rrWeight, 1.);
    if (randomFloat() > p){
        path.keepGoing = false;
    }
    // Add the energy we 'lose' by randomly terminating paths
    if(p>0.001){
        path.light *= 1. / p;
    }
}

void roulette(inout Path path){ roulette(path, 1.); }
