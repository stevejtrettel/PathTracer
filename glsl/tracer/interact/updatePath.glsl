// Integrate emit * exp(-absorb * t) along the ray.
vec3 volumeEmission(vec3 emit, vec3 absorb, float dist){
    vec3 x = absorb * dist;  // optical depth
    const vec3 threshold = vec3(0.001);

    // Near zero, subtracting exp(-x) from 1 loses precision.
    // Use the Taylor expansion for just those channels.
    vec3 taylor = 1. - x/2.;
    vec3 exact = (1. - exp(-x)) / max(x, threshold);

    return emit * dist * mix(taylor, exact, greaterThanEqual(x, threshold));
}

void applyMedium(inout Path path, float dist){
    vec3 emit = path.medium.emit;
    vec3 absorb = path.medium.absorb;

    // Collect the light emitted along this segment.
    if(emit != vec3(0.)){
        path.radiance += path.throughput * volumeEmission(emit, absorb, dist);
    }

    // Light from farther away travels through the whole segment.
    path.throughput *= exp(-absorb * dist);
}

// If no object claimed the landing, hit.surface still holds the old finish.
void emitFromSurface(inout Path path){
    if(path.hit.objectID != ID_NONE){
        path.radiance += path.throughput * path.hit.surface.emit;
    }
}
