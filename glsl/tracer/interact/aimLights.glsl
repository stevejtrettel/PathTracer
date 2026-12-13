// A diffuse bounce normally follows the cosine law. Half the time we
// try aiming it at a sphere or quad light instead. We still trace just one ray.
const float AIM_PROB = 0.5;

// The scene supplies one table per kind. The combined index starts
// with the spheres, followed by the quads.
int numLights();
int numSphereLights();
int numQuadLights();
SphereLight lightSphere(int i);
QuadLight lightQuad(int i);

struct DirectionSample {
    vec3 dir;
    float weight;
};

// A light wholly below the horizon or with no apparent area falls
// back to the original cosine draw. Only a usable light draws randoms.
vec3 aimAtLight(int i, vec3 p, vec3 n, vec3 diffuseDir){
    if(i < numSphereLights()){
        LightCone cone;
        if(lightCone(lightSphere(i), p, n, cone)) return sampleCone(cone, randomVec2());
    }
    else{
        QuadLight panel = lightQuad(i - numSphereLights());
        if(canAimAtQuad(panel, p, n)) return sampleQuad(panel, p, randomVec2());
    }
    return diffuseDir;
}

// Average every lamp's proposal, including overlaps and cosine fallbacks.
float lightPDF(vec3 p, vec3 n, vec3 dir, float diffusePDF, int picked){
    float density = 0.;
    for(int i = 0; i < numSphereLights(); i++){
        LightCone cone;
        density += lightCone(lightSphere(i), p, n, cone)
            ? conePDF(cone, dir, picked == i) : diffusePDF;
    }
    for(int i = 0; i < numQuadLights(); i++){
        QuadLight panel = lightQuad(i);
        density += canAimAtQuad(panel, p, n)
            ? quadPDF(panel, p, dir, picked == numSphereLights() + i) : diffusePDF;
    }
    return density / float(numLights());
}

DirectionSample sampleDiffuse(vec3 p, vec3 n, vec3 diffuseDir){
    int count = numLights();
    if(!aimLights || count == 0) return DirectionSample(diffuseDir, 1.);

    vec3 dir = diffuseDir;
    int picked = -1;
    if(randomFloat() < AIM_PROB){
        picked = min(int(randomFloat()*float(count)), count - 1);
        dir = aimAtLight(picked, p, n, diffuseDir);
    }

    // A light can straddle the horizon. Its lower part contributes nothing.
    float cosine = dot(dir, n);
    if(cosine <= 0.) return DirectionSample(dir, 0.);

    float diffusePDF = cosine / PI;
    float lightsPDF = lightPDF(p, n, dir, diffusePDF, picked);
    float samplingPDF = mix(diffusePDF, lightsPDF, AIM_PROB);
    return DirectionSample(dir, diffusePDF / samplingPDF);
}
