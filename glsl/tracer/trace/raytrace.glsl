// Intersect only the lamps and backdrop before marching the subject SDF.
float traceStop(Ray ray, out int environment){
    float stop = maxDist;
#ifdef SCENE_ENVIRONMENT
    environment = trace_Environment(ray, stop);
#else
    environment = ID_NONE;
#endif
#ifdef SCENE_EXACT
    // Older handwritten exports may still supply exact subject hits.
    float legacy = trace_Scene(ray);
    if(legacy <= stop){
        stop = legacy;
        environment = ID_NONE;
    }
#endif
    return stop;
}

float raytrace(Ray ray, out int environment){
    float stop = traceStop(ray, environment);
    float dist = raymarch(ray, stop);
    if(dist < stop) environment = ID_NONE;
    return dist;
}

float raytrace(Ray ray){
    int environment;
    return raytrace(ray, environment);
}
