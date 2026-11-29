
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
    //(HD tiles pass their tile number: they see tile-local fragCoords and each
    //restarts frameNumber, so without it every tile would repeat the others' noise)
    if(renderWindow){ initRandom(fragCoord + imageOffset, frameNumber, uint(sampleSeed)); }
    else { initRandom(fragCoord, frameNumber, uint(sampleSeed) + (renderPanel ? uint(panelToRender) + 1u : 0u)); }

    //spectral rendering: this ray's wavelength. Random across the visible band when
    //the spectral toggle is on; a fixed mid-wavelength (no shift, neutral tint) when
    //off — the branch also means OFF consumes no extra random, so it stays
    //byte-identical. See spectral.glsl.
    waveLength = spectral ? ldSample2D(LD_BOUNCE_EVT).y : 0.5;

    //set up the camera:
    Camera cam=buildCamFromUniforms();


    //get the initial path at camera
    Vector tv=cameraRay(cam, fragCoord);
    Path path=initializePath(tv);

    //tint the throughput by the wavelength (only while spectral; else stays vec3(1)).
    //The tint averages to white over the spectrum, so non-refractive surfaces keep
    //their RGB and only refraction separates colours.
    if(spectral){ path.light = spectralWeight(waveLength); }

    //build the scene
    buildScene();

    //which medium the camera is standing in. Not always air: a camera inside a
    //glass object should have its first segment billed to that glass.
    path.region = regionAt(path.tv.pos);
    path.medium = mediumOf(path.region, path.tv.pos);

    //debug fork: a non-zero mode replaces path tracing with a cheap one-shot debug
    //pass (preview shading / diagnostics). This is the ONLY debug branch in the
    //tracer — per pixel, once, coherent — so with debug off (mode 0) the path-trace
    //and march loops are untouched. See glsl/tracer/6Trace/debugPass.glsl.
    if(uDebugMode != 0){
        return debugPass(uDebugMode, path);
    }

    //do one trace out into the scene
    vec3 col = pathTrace(path);
    return col;   //(exposure is applied by the display pass)

}





//-------------------------------------------------
//THE MAIN FUNCTION
//-------------------------------------------------

void main() {
    vec3 pixel = newFrame(gl_FragCoord.xy);
    gl_FragColor=vec4(pixel, 1.);
}
