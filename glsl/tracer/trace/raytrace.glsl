// Intersect only the lamps and backdrop before marching the subject SDF.
float traceStop(Ray ray, out int environment, bool primary){
    float stop = maxDist;
    environment = ID_NONE;
#ifdef SCENE_LIGHT_TRACE
    if(!primary || cameraVisibleLights) environment = trace_Lights(ray, stop);
#endif
#ifdef SCENE_ENVIRONMENT
    int backdrop = trace_Environment(ray, stop);
    if(backdrop != ID_NONE) environment = backdrop;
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

// Standalone geometry queries include all enabled lights.
float traceStop(Ray ray, out int environment){
    return traceStop(ray, environment, false);
}

float raytrace(Ray ray, out int environment, bool primary){
    float stop = traceStop(ray, environment, primary);
    float dist = raymarch(ray, stop);
    if(dist < stop) environment = ID_NONE;
    return dist;
}

float raytrace(Ray ray, out int environment){
    return raytrace(ray, environment, false);
}

float raytrace(Ray ray){
    int environment;
    return raytrace(ray, environment);
}
