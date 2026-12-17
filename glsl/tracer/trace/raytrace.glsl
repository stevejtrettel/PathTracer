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
    return stop;
}

float raytrace(Ray ray, out int environment, bool primary){
    float stop = traceStop(ray, environment, primary);
    float dist = raymarch(ray, stop);
    if(dist < stop) environment = ID_NONE;
    return dist;
}
