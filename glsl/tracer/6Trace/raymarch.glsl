//-------------------------------------------------
// RAYMARCH
// march the scene sdf and return the distance to the nearest surface
// (or stopDist if none is reached first). does NOT update the path.
//
// two things make it faster than plain sphere tracing (docs/marching.md):
//   - the hit tolerance grows with distance marched
//   - each step is MARCH_RELAX times the safe radius; if that overshoots,
//     the next sample notices and we back up to the safe point
//
// MARCH_RELAX and MARCH_CONE are set with the other marching constants
// at the top of the assembled shader.
//-------------------------------------------------


float raymarch(Vector tv, float stopDist){

    float t          = 0.;   //distance marched so far
    float prevRadius = 0.;   //safe radius at the previous sample
    float stepLength = 0.;   //the step that carried us to the current sample
    float sgn = (sdf_Scene(tv) < 0.) ? -1. : 1.;   //start inside or outside the surface

    for (int i = 0; i < maxMarchSteps; i++){

        float raw    = sdf_Scene( tv );
        float radius = abs(raw);
        float signedRadius = sgn * raw;   //>0 while on the starting side

        //did the last step overshoot? it did if this sphere and the previous
        //one do not overlap: then back up to the safe point
        bool sorFail = (MARCH_RELAX > 1.) && (prevRadius + radius < stepLength);
        stepLength = sorFail ? (prevRadius - stepLength)      //negative: back up
                             : (signedRadius * MARCH_RELAX);  //the usual step
        prevRadius = radius;

        //a hit: close enough, for how far we have come
        float eps = EPSILON * (1. + MARCH_CONE * t);
        if(!sorFail && radius < eps){
            //stop slightly on the starting side, so the sign of the sdf at
            //the hit is not left to float noise
            return t + signedRadius - GEO_EPS;
        }

        //the stop distance is reached only when the SAFE radius clears it
        if(!sorFail && t + radius > stopDist){
            return stopDist;
        }
        //a relaxed step that would cross the stop: take the safe step
        if(t + stepLength > stopDist){
            stepLength = signedRadius;
        }

        t += stepLength;
        if(t > stopDist){
            return stopDist;
        }

        flow(tv, stepLength);
    }

    //if you hit nothing
    return stopDist;
}
