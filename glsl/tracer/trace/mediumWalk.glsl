//-------------------------------------------------
// MEDIUM WALK  (docs/material-system.md §5)
// light inside a material that scatters (wax, jade, milk): a random walk.
//
// only compiled when some object in the scene scatters. the scene then
// also supplies
//
//     bool insideOf(int id, vec3 p);   is p inside region `id`?
//-------------------------------------------------
#ifdef SCENE_SUBSURFACE


//distance to the boundary along tv, when you are inside and flowing by dt
//would put you outside. found by halving.
float bisect_Scatter(Vector tv, float dt, int region){
    float dist=0.;
    float testDist=dt;
    Vector temp;

    for(int i=0;i<16;i++){
        //divide the step size in half and test a flow by that amount
        testDist=testDist/2.;
        temp=tv;
        flow(temp, dist+testDist);
        //still inside: keep the half-step; else halve again
        if(insideOf(region, temp.pos)){
            dist+=testDist;
        }
    }
    return dist;
}


//glow and absorption picked up over a length dl of the walk
//(the same formula as updateFromVolume)
void absorbEmit(inout Path path, float dl){
    vec3 s = path.medium.absorb;
    vec3 T = exp(-s * dl);
    path.pixel += path.light * mix(path.medium.emit*dl, path.medium.emit*(1.-T)/max(s, vec3(1e-6)), step(vec3(1e-6), s));
    path.light  *= T;
}


//one leg of the walk: bounce around inside until the ray reaches the
//boundary (leaving it ON the surface, still inside) or dies
void walkInterior(inout Path path, float mfp, float blur, float scatterAtSurface){

    int scatterSteps=1000;
    float depth=0.;
    float flowDist;

    Vector tv=path.tv;
    Vector temp=path.tv;
    Vector randomDir;

    float rough=blur*blur;

    //does this medium absorb or glow at all?
    bool volumeActive = length(path.medium.absorb) > 1e-4 || length(path.medium.emit) > 1e-4;

    //THE SKIN: one extra scatter right as the light enters, for a material
    //with a thin milky layer over a clearer body (foam on beer).
    //it only acts on the way in, and has no thickness or color of its own.
    if(scatterAtSurface > 0.){
        temp=vNormalize(mix(temp, randomVector(temp.pos), scatterAtSurface*scatterAtSurface));
    }

    for (int i = 0; i < scatterSteps; i++){

        //fly first, then scatter: the first flight keeps the direction the
        //ray came in with
        tv=temp;
        flowDist=randomExponential(mfp);
        flow(temp,flowDist);

        //crossed the boundary of THIS region: find it and stop just inside
        if(!insideOf(path.region, temp.pos)){
            flowDist=bisect_Scatter(tv,flowDist,path.region);
            if(volumeActive){ absorbEmit(path, flowDist); }
            flow(tv,flowDist-GEO_EPS/2.);
            path.tv=tv;
            path.distance=depth+flowDist;
            path.numScatters=float(i);
            return;
        }

        //still inside: advance and pick up glow + absorption
        tv=temp;
        depth+=flowDist;
        if(volumeActive){ absorbEmit(path, flowDist); }

        roulette(path);
        if(!path.keepGoing){ return; }

        //scatter: turn toward a random direction
        randomDir=randomVector(temp.pos);
        temp=vNormalize(mix(temp,randomDir,rough));

    }

    //we got stuck inside the material
    path.numScatters=float(scatterSteps);
    path.distance=depth;
    path.keepGoing=false;
}


void mediumWalk(inout Path path){

    //the medium we are walking through. saved now, because reading the
    //surface at the exit overwrites path.dat
    float mfp =path.medium.mfp;
    float blur=path.medium.blur;
    float scatterAtSurface=path.medium.scatterAtSurface;

    for(int walkTry = 0; walkTry < 32; walkTry++){

        walkInterior(path, mfp, blur, scatterAtSurface);
        if(!path.keepGoing){ return; }   //absorbed or stuck inside

        //the surface at the exit point, seen from inside
        setData_Scene(path);

        //the surface's roughness blurs the direction, as at any surface:
        //a rough exit is wax, a smooth one is jade.
        //dat.normal faces the arriving ray, so it points inward.
        float exitRough2 = path.dat.surf.roughness*path.dat.surf.roughness;
        Vector inwardDir = path.dat.normal;
        if(exitRough2 > 0.){
            inwardDir = vNormalize(add(path.dat.normal, randomVector(path.tv.pos)));
        }

        //no reflection where the index is the same on both sides
        float ratio = iorRatio(path.dat);
        float F = (ratio != 1.) ? FresnelReflectAmount(ratio, path.tv, path.dat.normal, 0., 1.) : 0.;
        if(randomFloat() < F){
            //reflected back inside: keep walking.
            //after 8 tries roulette winds the path down; the last try stops.
            if(walkTry == 31){ path.keepGoing = false; return; }
            if(walkTry >= 7){
                roulette(path, 0.75);
                if(!path.keepGoing){ return; }
            }
            path.tv = vNormalize(mix(vReflect(path.tv, path.dat.normal), inwardDir, exitRough2));
            nudge(path.tv, path.dat.normal, 5.*GEO_EPS);
            path.medium = path.dat.front;
            path.region = path.dat.frontID;
        }
        else{
            //leave: refract at the exit, enter the medium outside,
            //and push off the surface
            path.tv = vNormalize(mix(vRefract(path.tv, path.dat.normal, ratio), negate(inwardDir), exitRough2));
            path.medium = path.dat.back;
            path.region = path.dat.backID;
            nudge(path.tv, path.dat.normal, -5.*GEO_EPS);
            path.subSurface = false;
            return;
        }
    }
}

#endif   //SCENE_SUBSURFACE
