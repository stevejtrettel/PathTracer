//-------------------------------------------------
// STEP FORWARD
// this is the basic step in path tracing
// start from one surface, move to the next intersection point
// and update the data appropriately
//-------------------------------------------------


void stepForward(inout Path path){

    if(isMedium(path.region)){
        //inside an object whose index varies with position: light curves,
        //so follow the ray with the ODE marcher
        odeMarch(path);
        if(!path.keepGoing){ return; }   //captured: no surface and no sky
    }
    else{
        //a straight ray: the nearest analytic surface gives a stop distance,
        //then march the sdf up to it. fog in the open air may scatter the
        //ray along the way (ambient.glsl)
        float distance = raytrace( path.tv, maxDist );
        distance       = raymarch( path.tv, distance );
        distance       = ambientTransport( path, distance );
        if(!path.keepGoing){ return; }
        flow(path.tv, distance);
        path.distance  = distance;
        path.dat.isSky = (distance > maxDist - 0.1);
    }

    //either way: add up the path length, and read off what we hit
    path.totalDistance += path.distance;
    if(!path.dat.isSky){ setData_Scene(path); }
}
