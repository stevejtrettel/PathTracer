// At each surface choose reflection, transmission or diffuse scattering.
// Each event's probability already accounts for its share of the light.
// See docs/material-system.md for the model.
void scatter(inout Path path, float survivalScale){

    // No surface claimed this point. Move forward to clear the missed hit.
    if(path.hit.objectID == ID_NONE){
        roulette(path, survivalScale);
        if(path.keepGoing) flow(path.ray, 10.*GEO_EPS);
        return;
    }

    Surface surface = path.hit.surface;
    vec3 n = path.hit.normal;

    // Snell's law. Compute the transmitted angle once for both Fresnel
    // and the direction of the refracted ray.
    float ratio = iorRatio(path.hit);
    float cosI = clamp(-dot(path.ray.dir, n), 0., 1.);
    float sinT2 = ratio*ratio*(1. - cosI*cosI);
    float cosT = sqrt(max(0., 1. - sinT2));

    // Evaluate Fresnel on the side with the lower index.
    float cosine = ratio > 1. ? cosT : cosI;
    float probSpecular = reflectChance(ratio, cosine, surface.gloss);
    float probTransmit = (1. - probSpecular)*surface.transmit;

    // Beyond the critical angle cosT is zero, so Fresnel gives 1.
    // Inside frosted glass the clear fraction reflects and the rest scatters.
    bool leaving = path.hit.frontID == path.hit.objectID;
    if(sinT2 > 1. && leaving && surface.transmit > 0.){
        probSpecular = surface.transmit;
        probTransmit = 0.;
    }

    // Choose the event and apply its tint before roulette. In particular,
    // the small weight of a ray aimed at a lamp must not kill it here.
    float draw = randomFloat();
    bool specular = draw < probSpecular;
    bool transmit = !specular && draw < probSpecular + probTransmit;
    vec3 diffuseDir = normalize(n + randomUnitVec3());

    if(specular){
        // Reflections whiten toward grazing angles.
        path.throughput *= mix(surface.specular, vec3(1.), pow(1. - cosI, 5.));
    }
    else{
        path.throughput *= surface.diffuse;
    }

    roulette(path, survivalScale);
    if(!path.keepGoing) return;

    // Push along the normal to clear the surface even at grazing angles.
    // Use this same origin for both sampling and weighting.
    vec3 outward = transmit ? -n : n;
    vec3 origin = path.ray.pos + 7.*GEO_EPS*outward;

    vec3 dir;
    if(specular){
        vec3 mirror = reflect(path.ray.dir, n);
        dir = blurDirection(mirror, diffuseDir, surface.roughness);
    }
    else if(transmit){
        vec3 refracted = ratio*path.ray.dir + (ratio*cosI - cosT)*n;
        dir = blurDirection(refracted, -diffuseDir, surface.roughness);
    }
    else{
        DirectionSample bounce = sampleDiffuse(origin, n, diffuseDir);
        if(bounce.weight == 0.){
            path.keepGoing = false;
            return;
        }
        dir = bounce.dir;
        path.throughput *= bounce.weight;
    }

    // Only transmission changes sides.
    if(transmit){
        path.medium = path.hit.back;
        path.region = path.hit.backID;
    }
    else{
        path.medium = path.hit.front;
        path.region = path.hit.frontID;
    }
    path.ray = Ray(origin, dir);
}
