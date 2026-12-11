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


//distance to the boundary along ray, when you are inside and flowing by dt
//would put you outside. found by halving.
float bisect_Scatter(Ray ray, float dt, int region){
    float dist=0.;
    float testDist=dt;

    for(int i=0;i<16;i++){
        //divide the step size in half and test a flow by that amount
        testDist=testDist/2.;
        //still inside: keep the half-step; else halve again
        if(insideOf(region, ray.pos + (dist+testDist)*ray.dir)){
            dist+=testDist;
        }
    }
    return dist;
}


//one leg of the walk: bounce around inside until the ray reaches the
//boundary (leaving it ON the surface, still inside) or dies
void walkInterior(inout Path path, float mfp, float blur, float scatterAtSurface){

    int scatterSteps=1000;
    float depth=0.;
    float flowDist;

    Ray ray=path.ray;
    float rough=blur*blur;

    //THE SKIN: one extra scatter right as the light enters, for a material
    //with a thin milky layer over a clearer body (foam on beer).
    //it only acts on the way in, and has no thickness or color of its own.
    if(scatterAtSurface > 0.){
        ray.dir=normalize(mix(ray.dir, randomUnitVec3(), scatterAtSurface*scatterAtSurface));
    }

    for (int i = 0; i < scatterSteps; i++){

        //fly first, then scatter: the first flight keeps the direction the
        //ray came in with
        flowDist=randomExponential(mfp);
        vec3 nextPos=ray.pos + flowDist*ray.dir;

        //crossed the boundary of THIS region: find it and stop just inside
        if(!insideOf(path.region, nextPos)){
            flowDist=bisect_Scatter(ray,flowDist,path.region);
            applyMedium(path, flowDist);
            flow(ray,flowDist-GEO_EPS/2.);
            path.ray=ray;
            path.distance=depth+flowDist;
            return;
        }

        //still inside: advance and pick up glow + absorption
        ray.pos=nextPos;
        depth+=flowDist;
        applyMedium(path, flowDist);

        roulette(path);
        if(!path.keepGoing){ return; }

        //scatter: turn toward a random direction
        ray.dir=normalize(mix(ray.dir,randomUnitVec3(),rough));

    }

    //we got stuck inside the material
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
        vec3 n = path.dat.normal;
        float exitRough2 = path.dat.surf.roughness*path.dat.surf.roughness;
        vec3 inwardDir = n;
        if(exitRough2 > 0.){
            inwardDir = normalize(n + randomUnitVec3());
        }

        //no reflection where the index is the same on both sides
        float ratio = iorRatio(path.dat);
        float F = (ratio != 1.) ? FresnelReflectAmount(ratio, path.ray.dir, n, 0., 1.) : 0.;
        if(randomFloat() < F){
            //reflected back inside: keep walking.
            //after 8 tries roulette winds the path down; the last try stops.
            if(walkTry == 31){ path.keepGoing = false; return; }
            if(walkTry >= 7){
                roulette(path, 0.75);
                if(!path.keepGoing){ return; }
            }
            path.ray.dir = normalize(mix(reflect(path.ray.dir, n), inwardDir, exitRough2));
            path.ray.pos += 5.*GEO_EPS*n;
            path.medium = path.dat.front;
            path.region = path.dat.frontID;
        }
        else{
            //leave: refract at the exit, enter the medium outside,
            //and push off the surface
            path.ray.dir = normalize(mix(refractDir(path.ray.dir, n, ratio), -inwardDir, exitRough2));
            path.medium = path.dat.back;
            path.region = path.dat.backID;
            path.ray.pos -= 5.*GEO_EPS*n;
            path.subSurface = false;
            return;
        }
    }
}

#endif   //SCENE_SUBSURFACE
