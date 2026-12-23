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

vec3 marchView(int view, Ray primaryRay, out float firstHit){
    int environment;
    MarchResult result = raytrace(primaryRay, environment, true);
    bool analytic = result.status == MARCH_CLEAR && result.distance < maxDist;
    bool hit = result.status == MARCH_HIT || analytic;
    firstHit = hit ? result.distance : 0.;

    if(view == VIEW_HEATMAP){
        if(result.status == MARCH_EXHAUSTED) return vec3(1.0, 0.1, 0.85);
        return heatColor(float(result.steps) / max(heatScale, 1.));
    }

    // DE quality: green where the gradient length is 1, toward red as it strays.
    if(!hit){ return vec3(0.02); }
    if(analytic){ return vec3(0.1, 0.9, 0.2); }
    vec3 hitPos = primaryRay.pos + result.distance*primaryRay.dir;
    sdfAll(hitPos);
    int id = surfaceID();
    if(id == ID_NONE) return vec3(1., 0., 1.);
    float dev = clamp(abs(gradientLength(id, hitPos) - 1.), 0., 1.);
    return mix(vec3(0.1, 0.9, 0.2), vec3(1.0, 0.15, 0.1), dev);
}
