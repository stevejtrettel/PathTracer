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
// path picks up here is a tint before roulette.
//-------------------------------------------------


void scatter(inout Path path, float survivalScale){

    //nothing claimed this landing: pass straight through
    if(!path.dat.render){
        path.medium = path.dat.back;
        path.region = path.dat.backID;
        roulette(path, survivalScale);
        if(path.keepGoing) flow(path.ray, 10.*GEO_EPS);
        return;
    }

    bool walked = inScatteringMedium(path);
    Surface surf = path.dat.surf;
    vec3 n = path.dat.normal;

    //Snell's law. Compute the transmitted angle once for both Fresnel
    //and the direction of the refracted ray.
    float ratio = iorRatio(path.dat);
    float cosI = clamp(-dot(path.ray.dir, n), 0., 1.);
    float sinT2 = ratio*ratio*(1. - cosI*cosI);
    float cosT = sqrt(max(0., 1. - sinT2));

    float cosine = ratio > 1. ? cosT : cosI;
    float probSpecular = reflectChance(ratio, cosine, surf.gloss);
    float probTransmit = (1. - probSpecular)*surf.transmit;

    //Beyond the critical angle cosT is zero, so Fresnel gives 1.
    //Inside frosted glass the clear fraction reflects and the rest scatters.
    if(sinT2 > 1. && path.dat.frontID == path.dat.hit && surf.transmit > 0.){
        probSpecular = surf.transmit;
        probTransmit = 0.;
    }

    //Choose the event and apply its tint before roulette. In particular,
    //the small weight of a ray aimed at a lamp must not kill it here.
    float draw = randomFloat();
    bool specular = draw < probSpecular;
    bool transmit = !specular && draw < probSpecular + probTransmit;
    vec3 diffuseDir = normalize(n + randomUnitVec3());

    if(specular){
        //Reflections whiten toward grazing angles.
        path.light *= mix(surf.specular, vec3(1.), pow(1. - cosI, 5.));
    }
    else{
        path.light *= surf.diffuse;
    }

    roulette(path, survivalScale);
    if(!path.keepGoing) return;

    //Use a fixed point on the outgoing side for both sampling and weighting.
    //Bisection lands close enough that the normal offset alone suffices.
    vec3 outward = transmit ? -n : n;
    vec3 origin = path.ray.pos + (walked ? 5. : 2.)*GEO_EPS*outward;
    vec3 dir;
    if(specular){
        vec3 mirror = reflect(path.ray.dir, n);
        dir = blurDirection(mirror, diffuseDir, surf.roughness);
    }
    else if(transmit){
        vec3 refracted = ratio*path.ray.dir + (ratio*cosI - cosT)*n;
        dir = blurDirection(refracted, -diffuseDir, surf.roughness);
    }
    else{
        DirectionSample bounce = sampleDiffuse(origin, n, diffuseDir);
        if(bounce.weight == 0.){
            path.keepGoing = false;
            return;
        }
        dir = bounce.dir;
        path.light *= bounce.weight;
    }

    if(transmit){
        path.medium = path.dat.back;
        path.region = path.dat.backID;
    }
    else{
        path.medium = path.dat.front;
        path.region = path.dat.frontID;
    }
    path.ray = Ray(origin, dir);
    if(!walked) flow(path.ray, 10.*GEO_EPS);
}
