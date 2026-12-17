// March views measure the straight ray directly, including failed marches.

// The gradient length of the hit object's signed field. A distance has 1.
float gradientLength(int id, vec3 p){
    const float e = 0.0006;
    return length(vec3(
        sdfOf(id, p + vec3(e,0,0)) - sdfOf(id, p - vec3(e,0,0)),
        sdfOf(id, p + vec3(0,e,0)) - sdfOf(id, p - vec3(0,e,0)),
        sdfOf(id, p + vec3(0,0,e)) - sdfOf(id, p - vec3(0,0,e))
    )) / (2.*e);
}

// A black, red, yellow, white ramp for the cost heatmap.
vec3 heatColor(float t){
    t = clamp(t, 0., 1.);
    return clamp(vec3(3.*t, 3.*t - 1., 3.*t - 2.), 0., 1.);
}

// The first hit of a ray, found with the same raymarch() the render uses.
bool measureMarch(Ray ray, out vec3 hitPos, out int steps, out float total, out bool analytic){
    int environment;
    float stop = traceStop(ray, environment, true);
    bool marchedHit;
    raymarch(ray, stop, steps, marchedHit, total);
    analytic = !marchedHit && stop < maxDist && total >= stop;
    if(analytic) total = stop;
    hitPos = ray.pos + total*ray.dir;
    return marchedHit || analytic;
}

vec3 marchView(int view, Ray primaryRay, out float firstHit){
    firstHit = 0.;
    vec3 hitPos;
    int steps;
    float total;
    bool analytic;
    bool hit = measureMarch(primaryRay, hitPos, steps, total, analytic);
    if(hit){ firstHit = total; }

    if(view == VIEW_HEATMAP){
        // Magenta flags rays that ran out of steps.
        if(!hit && total < maxDist*0.99){ return vec3(1.0, 0.1, 0.85); }
        return heatColor(float(steps) / max(heatScale, 1.));
    }

    // DE quality: green where the gradient length is 1, toward red as it strays.
    if(!hit){ return vec3(0.02); }
    if(analytic){ return vec3(0.1, 0.9, 0.2); }
    sdfAll(hitPos);
    int id = surfaceID();
    if(id == ID_NONE) return vec3(1., 0., 1.);
    float dev = clamp(abs(gradientLength(id, hitPos) - 1.), 0., 1.);
    return mix(vec3(0.1, 0.9, 0.2), vec3(1.0, 0.15, 0.1), dev);
}
