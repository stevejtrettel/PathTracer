#include ../accumulate/accumulate.glsl

uniform highp sampler2D previousImage;
uniform highp sampler2D previousNormal;
uniform float sampleNumber;
uniform int uView;
layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 fragNormal;

// All views start with the same lens, wavelength and random sequence.
Path cameraPath(vec2 fragCoord){
    initRandom(fragCoord, sampleNumber);
    waveLength = dispersion > 0. ? randomFloat() : 0.5;

    Camera camera = buildCamFromUniforms();
    Ray ray = cameraRay(camera, fragCoord);
    Path path = initializePath(ray);
    if(dispersion > 0.) path.throughput = spectralWeight(waveLength);

    // The camera can start inside glass, fog or a scattering solid.
    path.region = regionAt(ray.pos);
    path.medium = mediumOf(path.region, ray.pos);
    return path;
}

// Keep the latest first-hit distance for camera picking.
vec4 record(highp sampler2D previous, vec3 value, float firstHit){
    return vec4(accumulate(previous, value, sampleNumber), firstHit);
}

void main(){
    Path path = cameraPath(gl_FragCoord.xy);
    float firstHit;
    vec3 color;
    if(uView == VIEW_RENDER){
        color = pathTrace(path, firstHit);
    }
    else if(uView == VIEW_VISIBLE_ALBEDO || uView == VIEW_VISIBLE_NORMALS){
        SurfaceTrace trace = traceSurface(path, GUIDE_STEPS);
        firstHit = trace.firstHit;
        color = trace.albedo;
        fragNormal = record(previousNormal, trace.visibleNormal, firstHit);
    }
    else if(uView == VIEW_OPTICAL_PREVIEW)
        color = opticalPreview(path, firstHit);
    else if(uView == VIEW_HEATMAP || uView == VIEW_DE_QUALITY)
        color = marchView(uView, path.ray, firstHit);
    else
        color = surfaceView(uView, path, firstHit);

    fragColor = record(previousImage, color, firstHit);
}
