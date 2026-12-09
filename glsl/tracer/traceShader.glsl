
//---------------------------------------------------------------------
//INCLUDES
//all the other code that runs this shader AFTER defining walls lights and objects
//-----------------------------------------------------------------------

#include 5Scene/scene.glsl
#include 6Trace/_trace.glsl


//---------------------------------------------------------------------
//New Frame
//this is the main function of the path tracer
// it takes in a pixel coordinate, traces the scene and returns a color
//-----------------------------------------------------------------------



//get the new frame
vec3 newFrame(vec2 fragCoord ){

    // initialize the random number seed from pixel and frame
    //(and the tile number, in an HD render)
    initRandom(fragCoord, frameNumber, renderPanel ? uint(panelToRender) + 1u : 0u);

    //this ray's wavelength: random when spectral is on, the middle one when off
    waveLength = spectral ? ldSample2D(LD_BOUNCE_EVT).y : 0.5;

    //set up the camera:
    Camera cam=buildCamFromUniforms();


    //get the initial path at camera
    Vector tv=cameraRay(cam, fragCoord);
    Path path=initializePath(tv);

    //tint the light by the wavelength (see spectral.glsl)
    if(spectral){ path.light = spectralWeight(waveLength); }

    //which medium the camera is standing in (not always air)
    path.region = regionAt(path.tv.pos);
    path.medium = mediumOf(path.region, path.tv.pos);

    //a debug view replaces the path trace (6Trace/debugPass.glsl)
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

void main() {
    vec3 pixel = newFrame(gl_FragCoord.xy);
    gl_FragColor=vec4(pixel, 1.);
}

