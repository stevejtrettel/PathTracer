//-------------------------------------------------
// RAYTRACE
// this function raytraces a scene
// does NOT update the path, but gives the distance to an intersection
//-------------------------------------------------


float raytrace(Ray ray, float stopDist){


    float dist = trace_Scene(ray);

    //if we hit something
    if(dist<stopDist){
        //move slightly less than the full distance to stop right before the object
        return dist- GEO_EPS/2.;
    }

    //otherwise, return the threshold
    return stopDist;
}

