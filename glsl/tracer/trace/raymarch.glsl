const int MARCH_HIT = 0;        // Found a surface in the distance field.
const int MARCH_CLEAR = 1;      // Reached the analytic stop or sky.
const int MARCH_EXHAUSTED = 2;  // Visibility beyond the last sample is unknown.

struct MarchResult {
    float distance;
    int status;
    int steps;
};

// About two float32 machine epsilons for the position update.
const float MARCH_POSITION_ERROR = 2.4e-7;

// See docs/marching.md for the overlap test and the growing hit tolerance.
MarchResult raymarch(Ray ray, float stopDist){
    float t = 0.;
    float previousRadius = 0.;
    float stepLength = 0.;

    for(int i = 0; i < maxMarchSteps; i++){
        int steps = i + 1;
        float radius = sdf_Scene(ray.pos);

        // If consecutive spheres don't overlap, the last step may have
        // skipped a surface. Back up to the edge of the previous sphere.
        // Adding a short step to a large coordinate can round across a sheet.
        // Allow for position error as well as rounding of the step itself.
        float positionError = MARCH_POSITION_ERROR * dot(abs(ray.pos), abs(ray.dir));
        bool overshot = stepLength > previousRadius &&
                        previousRadius + radius <= stepLength * 1.000001 + positionError;
        if(overshot){
            stepLength = previousRadius - stepLength;
        }
        else{
            // Only the safe radius can rule out a closer surface.
            if(t + radius >= stopDist) return MarchResult(stopDist, MARCH_CLEAR, steps);

            float tolerance = EPSILON * (1. + MARCH_CONE * t);
            if(radius < tolerance) return MarchResult(t + radius, MARCH_HIT, steps);
            stepLength = radius * MARCH_RELAX;
        }
        previousRadius = radius;

        // Fall back to a safe step if the longer one would cross the stop.
        if(t + stepLength > stopDist) stepLength = radius;

        t += stepLength;
        flow(ray, stepLength);
    }

    // The last step is still speculative. Keep the distance for diagnostics.
    return MarchResult(t, MARCH_EXHAUSTED, maxMarchSteps);
}
