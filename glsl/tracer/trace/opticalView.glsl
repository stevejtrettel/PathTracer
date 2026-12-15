// A fixed light reveals the shape behind the glass. Limit the brightness
// of lamps so an occasional reflection cannot swamp a short preview.
vec3 previewLight(Path path, SurfaceTrace trace, vec3 sun){
    if(!path.keepGoing) return vec3(0.);
    // If we ran out of steps, shade the front with the tint we collected.
    if(trace.capped){
        float front = max(dot(trace.firstNormal, sun), 0.);
        return trace.albedo * (0.08 + 0.26 * front);
    }
    if(path.hit.isSky) return path.throughput * getSky(path.ray.dir);

    float daylight = max(0., dot(trace.visibleNormal, sun));
    float facing = max(0., dot(trace.visibleNormal, -path.ray.dir));
    vec3 lit = trace.albedo * (0.18 + 0.65*daylight + 0.28*facing);
    vec3 lamp = path.throughput * min(path.hit.surface.emit, vec3(1.));
    return lit + lamp;
}

// A soft highlight keeps clear glass visible against a plain background.
float frontHighlight(vec3 incoming, vec3 normal, vec3 sun){
    float facing = clamp(-dot(incoming, normal), 0., 1.);
    float shine = max(0., dot(reflect(incoming, normal), sun));
    return 0.18*pow(1. - facing, 3.) + 0.20*pow(shine, 18.);
}

const int PREVIEW_STEPS = 8;

vec3 opticalPreview(Path path, out float firstHit){
    vec3 incoming = path.ray.dir;
    SurfaceTrace trace = traceSurface(path, PREVIEW_STEPS);
    firstHit = trace.firstHit;

    vec3 sun = normalize(vec3(-0.6, 1., 0.4));
    vec3 light = path.radiance + previewLight(path, trace, sun);
    if(trace.optical) light += frontHighlight(incoming, trace.firstNormal, sun);
    return light;
}
