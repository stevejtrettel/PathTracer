// A smooth, non-emitting mirror or a clear interface lets us keep looking.
bool isDelta(Hit hit){
    Surface s = hit.surface;
    if(s.roughness > 0. || s.emit != vec3(0.)) return false;
    if(s.gloss == 1.) return true;
    return s.transmit == 1. && hit.back.meanFreePath == 0.;
}

const int GUIDE_STEPS = 64;

struct SurfaceTrace {
    // The first surface
    float firstHit;       // distance from the first step, for picking
    vec3  firstNormal;    // first boundary claimed by an object
    bool  optical;        // that boundary was a mirror or clear glass

    // What we see
    vec3  visibleNormal;  // zero if we never reach a visible surface
    vec3  albedo;         // includes tint along the path

    bool  capped;         // we ran out of steps
};

// Follow one ray, leaving path at the end for preview lighting.
SurfaceTrace traceSurface(inout Path path, int steps){
    SurfaceTrace trace = SurfaceTrace(0., vec3(0.), false, vec3(0.), vec3(0.), false);
    bool foundFirst = false;

    // Keep dispersion in the ray. Its weight measures only the tint along the way.
    path.throughput = vec3(1.);
    path.useRoulette = false;

    for(int i = 0; i < steps; i++){
        stepForward(path, i == 0);
        if(!path.keepGoing) return trace;
        if(path.hit.isSky){
            if(trace.optical) trace.albedo = path.throughput;
            return trace;
        }
        if(i == 0) trace.firstHit = path.distance;

        if(path.hit.objectID != ID_NONE){
            bool delta = isDelta(path.hit);
            if(!foundFirst){
                trace.firstNormal = path.hit.normal;
                trace.optical = delta;
                foundFirst = true;
            }
            if(!delta){
                trace.visibleNormal = path.hit.normal;
                trace.albedo = path.throughput * surfaceAlbedo(path.hit.surface);
                return trace;
            }
        }

        // scatter also advances past a landing that no object claimed.
        scatter(path, 1.);
        if(!path.keepGoing) return trace;
    }

    // There is a tint but no final normal when the walk runs out of steps.
    trace.capped = true;
    trace.albedo = path.throughput;
    return trace;
}
