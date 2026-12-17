#ifdef SCENE_SUBSURFACE

// Shorten a flight starting inside the region if it reaches a boundary.
// Keep a on the inside. A convex region needs only the endpoint test.
bool firstBoundary(Ray ray, int region, inout float dist){
    float a = 0.;
    float b = dist;

#ifdef MARCH_INTERIOR
    // Probe in order so a flight can cross a cavity and end back inside.
    // If the initial push missed or the march stalls, fall back to the
    // endpoint test on the remaining segment.
    float d = regionDistance(region, ray.pos);
    for(int i = 0; i < 256 && d < 0.; i++){
        float t = min(a + max(-d, GEO_EPS/16.), dist);
        if(t <= a) break;
        d = regionDistance(region, ray.pos + t*ray.dir);
        if(d >= 0.){
            b = t;
            break;
        }
        if(t == dist) return false;
        a = t;
    }
#endif

    if(b == dist && insideOf(region, ray.pos + b*ray.dir)) return false;
    for(int i = 0; i < 16; i++){
#ifdef MARCH_INTERIOR
        if(b - a < GEO_EPS/20.) break;
#endif
        float mid = (a + b)/2.;
        if(insideOf(region, ray.pos + mid*ray.dir)) a = mid;
        else b = mid;
    }
    dist = a;
    return true;
}

#endif
