// Find the nearest surface along a straight ray, or maxDist for the sky.
// An exact hit gives the marcher a place to stop.
float raytrace(Ray ray){
    float stop = trace_Scene(ray);
    return raymarch(ray, stop);
}
