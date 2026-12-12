// One sample per pixel. RGB holds linear radiance. The camera controls
// use alpha for the first hit distance, with zero for the sky.
vec4 newFrame(vec2 fragCoord){
    initRandom(fragCoord, frameNumber);
    waveLength = dispersion > 0. ? randomFloat() : 0.5;

    Camera camera = buildCamFromUniforms();
    Ray ray = cameraRay(camera, fragCoord);
    Path path = initializePath(ray);
    if(dispersion > 0.) path.light = spectralWeight(waveLength);

    // The camera can start inside glass, fog or a scattering solid.
    path.region = regionAt(ray.pos);
    path.medium = mediumOf(path.region, ray.pos);

    float firstHit;
    vec3 color;
    if(uDebugMode == 0) color = pathTrace(path, firstHit);
    else color = debugPass(uDebugMode, path, firstHit);

    return vec4(color, firstHit);
}

out vec4 fragColor;

void main(){
    fragColor = newFrame(gl_FragCoord.xy);
}
