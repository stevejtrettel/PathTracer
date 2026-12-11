//---------------------------------------------------------------------
//New Frame
//this is the main function of the path tracer
// it takes in a pixel coordinate, traces the scene and returns a color
//-----------------------------------------------------------------------



//get the new frame
vec3 newFrame(vec2 fragCoord ){

    // initialize the random number seed from pixel and frame
    initRandom(fragCoord, frameNumber);

    //this ray's wavelength: random when spectral is on, the middle one when off
    waveLength = spectral ? randomFloat() : 0.5;

    //set up the camera:
    Camera cam=buildCamFromUniforms();


    //get the initial path at camera
    Ray ray=cameraRay(cam, fragCoord);
    Path path=initializePath(ray);

    //tint the light by the wavelength (see spectral.glsl)
    if(spectral){ path.light = spectralWeight(waveLength); }

    //which medium the camera is standing in (not always air)
    path.region = regionAt(path.ray.pos);
    path.medium = mediumOf(path.region, path.ray.pos);

    //a debug view replaces the path trace (trace/debugPass.glsl)
    if(uDebugMode != 0){
        return debugPass(uDebugMode, path);
    }

    //do one trace out into the scene
    vec3 col = pathTrace(path);
    return col;   //(exposure is applied by the display shader)

}





//-------------------------------------------------
//THE MAIN FUNCTION
//-------------------------------------------------

out vec4 fragColor;

void main() {
    vec3 pixel = newFrame(gl_FragCoord.xy);
    fragColor = vec4(pixel, 1.);
}

