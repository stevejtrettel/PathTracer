//-------------------------------------------------
// SCATTER  (docs/material-system.md §3)
// what a ray does when it hits a surface. one of three things, at random:
//
//     SPECULAR  reflect                         chance F (fresnel)
//     TRANSMIT  cross into the medium beyond    chance (1-F)*transmit
//     DIFFUSE   leave in a random direction     whatever is left
//
// roughness blurs the reflected or refracted direction toward the diffuse
// one: 0 is a mirror, 1 is matte.
//
// the chances are each event's share of the light, so the only thing the
// path picks up here is a tint (updateFromSurface). the one exception is a
// diffuse bounce aimed at a light (aimLights.glsl), which carries a weight.
//-------------------------------------------------


//two unit vectors perpendicular to n and to each other
void tangentFrame(vec3 n, out vec3 t1, out vec3 t2){
    vec3 a = abs(n.x) > 0.9 ? vec3(0,1,0) : vec3(1,0,0);
    t1 = normalize(cross(n, a));
    t2 = cross(n, t1);
}


#include aimLights.glsl


void scatter( inout Path path ){

    //nothing claimed this landing: pass straight through
    if(!path.dat.render){
        path.type=3;
        path.medium=path.dat.back;
        path.region=path.dat.backID;
        path.subSurface=false;
        flow(path.tv, 10.*GEO_EPS);
        return;
    }

    Surface surf=path.dat.surf;
    Vector normal=path.dat.normal;

    float rough2=surf.roughness*surf.roughness;

    //---- the chances --------------------------------------------------------
    //no fresnel where the index is the same on both sides and there is no gloss
    float ratio=iorRatio(path.dat);
    float F=0.;
    if(surf.gloss!=0. || ratio!=1.){
        F=FresnelReflectAmount(ratio, path.tv, normal, surf.gloss, 1.);
    }
    float probSpecular=F;
    float probTransmit=(1.-F)*surf.transmit;
    //frosted glass, from inside, past the critical angle: the clear part
    //reflects everything, the frosted part still scatters
    float cosI=clamp(-vDot(path.tv, normal), 0., 1.);
    bool insideTIR = path.dat.frontID == path.dat.hit && ratio > 1. && ratio*ratio*(1.-cosI*cosI) > 1.;
    if(insideTIR && surf.transmit > 0.){
        probSpecular=surf.transmit;
        probTransmit=0.;
    }
    //diffuse takes the remainder

    //---- pick one -----------------------------------------------------------
    //the first hit draws from the pixel's low-discrepancy samples (random.glsl)
    bool firstHit = (pathBounce == 0);
    float random = firstHit ? ldSample2D(LD_BOUNCE_EVT).x : randomFloat();
    vec2 dirSample = firstHit ? ldSample2D(LD_BOUNCE_DIR) : vec2(randomFloat(), randomFloat());
    Vector diffuseDir=vNormalize(add(normal, Vector(path.tv.pos, unitVec3From(dirSample))));
    Vector newDir;

    if(random < probSpecular){

        //SPECULAR: reflect, blurred toward diffuse by the roughness
        path.type=2;
        path.medium=path.dat.front;
        path.region=path.dat.frontID;
        path.subSurface=false;

        //the specular color whitens toward grazing angles
        path.dat.surf.specular=mix(path.dat.surf.specular, vec3(1.), pow(1.-cosI, 5.));

        newDir=vReflect(path.tv, normal);
        newDir=vNormalize(mix(newDir, diffuseDir, rough2));

    }

    else if(random < probSpecular+probTransmit){

        //TRANSMIT: refract into the medium beyond, blurred by the roughness.
        //if that medium scatters, the walk runs next (mediumWalk.glsl)
        path.type=3;
        path.medium=path.dat.back;
        path.region=path.dat.backID;
        path.subSurface=(path.dat.back.mfp < 0.99*maxDist);

        newDir=vRefract(path.tv, normal, ratio);
        newDir=vNormalize(mix(newDir, negate(diffuseDir), rough2));

    }

    else{

        //DIFFUSE
        path.type=1;
        path.medium=path.dat.front;
        path.region=path.dat.frontID;
        path.subSurface=false;

        //the random direction, or one aimed at a light
        newDir=aimDiffuse(path, normal, diffuseDir, dirSample);

    }

    //----set the new vector and push off the surface
    //(off the surface first, to the side the ray leaves toward, then along it)
    path.tv=newDir;
    nudge(path.tv, normal, (vDot(newDir, normal) > 0. ? 2. : -2.)*GEO_EPS);
    flow(path.tv, 10.*GEO_EPS);

}
