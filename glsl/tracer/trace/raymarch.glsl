// March the scene's distance field up to the nearest exact hit or the sky.
// The debug views also use the step count and the distance we reached.
// See docs/marching.md for the overlap test and the growing hit tolerance.
float raymarch(Ray ray, float stopDist, out int steps, out bool hit, out float marched){
    float t = 0.;
    float previousRadius = 0.;
    float stepLength = 0.;
    float startSign = 1.;
    steps = 0;
    hit = false;

    for(int i = 0; i < maxMarchSteps; i++){
        steps = i + 1;
        float sd = sdf_Scene(ray.pos);
        if(i == 0) startSign = sd < 0. ? -1. : 1.;
        float radius = abs(sd);
        float signedRadius = startSign * sd;  // positive on the starting side

        // If consecutive spheres don't overlap, the last step may have
        // skipped a surface. Back up to the edge of the previous sphere.
        // Tangent spheres can touch right on a sheet. Allow for roundoff.
        bool overshot = stepLength > previousRadius &&
                        previousRadius + radius <= stepLength * 1.000001;
        if(overshot){
            stepLength = previousRadius - stepLength;
        }
        else{
            float tolerance = EPSILON * (1. + MARCH_CONE * t);
            if(radius < tolerance){
                marched = clamp(t + signedRadius, 0., stopDist);
                hit = marched < stopDist;
                return marched;
            }

            // Only the safe radius can rule out a closer surface.
            if(t + radius > stopDist){
                marched = stopDist;
                return stopDist;
            }
            stepLength = signedRadius * MARCH_RELAX;
        }
        previousRadius = radius;

        // Fall back to a safe step if the longer one would cross the stop.
        if(t + stepLength > stopDist) stepLength = signedRadius;

        t += stepLength;
        if(t > stopDist){
            marched = stopDist;
            return stopDist;
        }
        flow(ray, stepLength);
    }

    // Out of steps. Keep the actual distance for the debug heatmap.
    marched = t;
    return stopDist;
}

float raymarch(Ray ray, float stopDist){
    int steps;
    bool hit;
    float marched;
    return raymarch(ray, stopDist, steps, hit, marched);
}
