//-------------------------------------------------
// SCATTER — the event tree  (docs/material-system.md §3)
//
//     r ~ U[0,1)
//     ├─ SPECULAR  tinted reflection (F0 whitening)     P = F
//     ├─ TRANSMIT  cross into the medium beyond         P = (1-F)·transmit
//     └─ DIFFUSE   cosine hemisphere (dense-interior shortcut)
//
// ROUGHNESS is a blur of the outgoing direction: the mirror reflection (or the
// refraction) is blended toward the diffuse direction on its own side of the
// surface by roughness². At 0 the surface is a mirror, at 1 it is matte. The
// blend of two directions on one side of the surface stays on that side, so
// nothing needs correcting afterwards. Fresnel always sees the true normal.
//
// The lobe probabilities ARE the lobes' energy fractions (F comes from the
// interface's index ratio, floored by the artistic gloss knob), so the
// throughput only ever picks up tints in updateFromSurface. Dividing by a
// probability here would double-count lobe energy.
//
// The ONE exception: the diffuse lobe may aim its direction at a sphere light
// (aimLights.glsl), which costs a single closed-form weight on the throughput —
// the lobe's density over the aimed mixture's. Everything else is weight-free.
//-------------------------------------------------


//an orthonormal tangent pair for n (branch on the dominant axis for stability);
//aimLights.glsl lays out its cone sample in it
void tangentFrame(vec3 n, out vec3 t1, out vec3 t2){
    vec3 a = abs(n.x) > 0.9 ? vec3(0,1,0) : vec3(1,0,0);
    t1 = normalize(cross(n, a));
    t2 = cross(n, t1);
}


//diffuse bounces may aim at the sphere lights (forward only; see the file)
#include aimLights.glsl


void scatter( inout Path path ){

    //a landing nothing claimed: pass straight through into the medium beyond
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

    //---- the probabilities -------------------------------------------------
    //base Fresnel runs only for a gloss floor or a real index step: an
    //index-MATCHED interface (IOR == 1, e.g. the Luneburg rim or a thin surface)
    //is physically reflectionless, and Schlick's x^5 grazing term does not
    //vanish at n == 1 — running it there would paint phantom reflections.
    float ratio=iorRatio(path.dat);
    float F=0.;
    if(surf.gloss!=0. || ratio!=1.){
        F=FresnelReflectAmount(ratio, path.tv, normal, surf.gloss, 1.);
    }
    float probSpecular=F;
    float probTransmit=(1.-F)*surf.transmit;
    //FROSTED GLASS, FROM INSIDE, PAST THE CRITICAL ANGLE: the clear part of the
    //surface reflects everything (total internal reflection) but the frosted
    //part (1 - transmit) still scatters. Without this, light the frost threw
    //into a steep angle inside the glass could never be scattered back out.
    float cosI=clamp(-vDot(path.tv, normal), 0., 1.);
    bool insideTIR = path.dat.frontID == path.dat.hit && ratio > 1. && ratio*ratio*(1.-cosI*cosI) > 1.;
    if(insideTIR && surf.transmit > 0.){
        probSpecular=surf.transmit;
        probTransmit=0.;
    }
    //diffuse takes the remainder

    //---- select the event --------------------------------------------------
    //at the first hit these come from the pixel's low-discrepancy sequence (the
    //dimensions whose noise dominates a direct/first-indirect image); after that,
    //from the path's PCG stream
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

        //the tint this event picks up (in updateFromSurface) is the surface's
        //specular colour head-on, whitening toward grazing — per-channel
        //Schlick. A no-op for white-specular materials; it is what makes a
        //metal go white edge-on.
        path.dat.surf.specular=mix(path.dat.surf.specular, vec3(1.), pow(1.-cosI, 5.));

        newDir=vReflect(path.tv, normal);
        newDir=vNormalize(mix(newDir, diffuseDir, rough2));

    }

    else if(random < probSpecular+probTransmit){

        //TRANSMIT: cross into the medium beyond, refracting, blurred toward
        //the diffuse direction on the far side by the roughness (rough glass;
        //at roughness 1, translucent paper). Total internal reflection cannot
        //reach this branch: Fresnel returns 1 there, which is all specular.
        //If that medium scatters, the walk runs next (pathTrace/mediumWalk).
        path.type=3;
        path.medium=path.dat.back;
        path.region=path.dat.backID;
        path.subSurface=(path.dat.back.mfp < 0.99*maxDist);

        newDir=vRefract(path.tv, normal, ratio);
        newDir=vNormalize(mix(newDir, negate(diffuseDir), rough2));

    }

    else{

        //DIFFUSE: the analytic shortcut for an interior too dense to walk
        path.type=1;
        path.medium=path.dat.front;
        path.region=path.dat.frontID;
        path.subSurface=false;

        //the cosine direction, or a direction aimed at a sphere light (the
        //sample that made the cosine direction also places the cone sample)
        newDir=aimDiffuse(path, normal, diffuseDir, dirSample);

    }

    //----set the new vector and push off the surface
    path.tv=newDir;
    //lift off the surface first, to the side the new ray leaves toward. Pushing
    //along the ray alone left a GRAZING ray (a mirror or glass reflection at a
    //silhouette) within EPSILON of the surface it had just left: the next march
    //re-hit it at once and read the hit as leaving from the inside. Marched glass
    //got a black rim (white-furnace test: 0.76 at the silhouette instead of 1).
    //mediumWalk pushes off along the normal the same way.
    nudge(path.tv, normal, (vDot(newDir, normal) > 0. ? 2. : -2.)*GEO_EPS);
    flow(path.tv, 10.*GEO_EPS);

}
