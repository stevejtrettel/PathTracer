// An exact hit gives the marcher a place to stop. A subject wins a tie.
float traceStop(Ray ray, out int environment){
    float stop = trace_Scene(ray);
#ifdef SCENE_ENVIRONMENT
    environment = trace_Environment(ray, stop);
#else
    environment = ID_NONE;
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
