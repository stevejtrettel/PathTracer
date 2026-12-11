//---------------------------------------------------------------------
// NEW FRAME
// traces one light path for a pixel and returns vec4(color, firstHit):
//   .rgb  linear radiance sample (exposure is applied by display.glsl)
//   .a    world distance to the first surface hit, or 0 for sky (read on
//         demand by Controls for focusing/pivoting under the cursor)
//---------------------------------------------------------------------

vec4 newFrame(vec2 fragCoord){

    //initialize the random number seed from pixel and frame
    initRandom(fragCoord, frameNumber);

    //this ray's wavelength: random when dispersion > 0, the middle one when 0
    waveLength = (dispersion > 0.) ? randomFloat() : 0.5;

    //set up the camera and launch the primary ray
    Camera cam = buildCamFromUniforms();
    Ray    ray = cameraRay(cam, fragCoord);
    Path  path = initializePath(ray);

    //tint the light by the wavelength (see spectral.glsl)
    if(dispersion > 0.){ path.light = spectralWeight(waveLength); }

    //which medium the camera is standing in (not always air)
    path.region = regionAt(path.ray.pos);
    path.medium = mediumOf(path.region, path.ray.pos);

    float hitDist = 0.;

    //a debug view replaces the path trace (trace/debugPass.glsl)
    if(uDebugMode != 0){
        vec3 col = debugPass(uDebugMode, path, hitDist);
        return vec4(col, hitDist);
    }

    //trace one full light path through the scene
    vec3 col = pathTrace(path, hitDist);
    return vec4(col, hitDist);
}


out vec4 fragColor;

void main(){
    fragColor = newFrame(gl_FragCoord.xy);
}
