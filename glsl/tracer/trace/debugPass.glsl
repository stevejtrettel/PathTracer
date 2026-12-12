// Surface views follow the primary ray to its first hit.
// March views measure the straight ray directly, including failed marches.
// Differentiate the hit object's signed field across the boundary.
float dbgGradMag(int id, vec3 p){
    const float e = 0.0006;
    return length(vec3(
        sdfOf(id, p + vec3(e,0,0)) - sdfOf(id, p - vec3(e,0,0)),
        sdfOf(id, p + vec3(0,e,0)) - sdfOf(id, p - vec3(0,e,0)),
        sdfOf(id, p + vec3(0,0,e)) - sdfOf(id, p - vec3(0,0,e))
    )) / (2.*e);
}

// black -> red -> yellow -> white ramp for the cost heatmap
vec3 dbgHeat(float t){
    t = clamp(t, 0., 1.);
    return clamp(vec3(3.*t, 3.*t - 1., 3.*t - 2.), 0., 1.);
}

// the first hit of a ray, using the real raymarch() so debug views stay in sync
bool dbgMarch(Ray ray, out vec3 hitPos, out int steps, out float total, out bool analytic){
    float stop = trace_Scene(ray);       // nearest exact surface (or maxDist)
    bool marchedHit;
    raymarch(ray, stop, steps, marchedHit, total);
    analytic = !marchedHit && stop < maxDist && total >= stop;
    if(analytic) total = stop;
    hitPos = ray.pos + total*ray.dir;
    return marchedHit || analytic;
}

vec3 focusPreview(vec3 lit, vec3 pos){
    Camera camera = buildCamFromUniforms();
    vec3 point = toCameraFrame(camera.pose, pos);
    float error = focusError(camera.lens, point) / max(dbgFocusBand, 0.0002);
    vec3 gray = vec3(dot(lit, vec3(0.299, 0.587, 0.114)));

    if(error < 1.) return mix(gray, vec3(0.1, 1., 1.), 0.75);
    if(error < 2.5) return mix(gray, vec3(0.2, 1., 0.3), 0.55);
    if(error < 5.) return mix(gray, vec3(1., 0.9, 0.2), 0.38);
    return gray;
}

vec3 debugPass(int mode, Path path, out float firstHit){
    Ray primaryRay = path.ray;
    firstHit = 0.;

    // --- views of the surface (lit preview, normals, focus peaking)
    if(mode == 1 || mode == 2 || mode == 5){
        stepForward(path);
        if(path.keepGoing && !path.hit.isSky){ firstHit = path.distance; }
        if(path.hit.isSky){
            return (mode == 2) ? vec3(0.02) : getSky(primaryRay.dir);
        }
        // Mark unclaimed landings in magenta.
        if(path.hit.objectID == ID_NONE){ return vec3(1., 0., 1.); }

        vec3 n = path.hit.normal;
        if(mode == 2){ return 0.5 + 0.5*n; }                           // normals: xyz -> rgb

        vec3 lit = path.hit.surface.diffuse * (0.25 + 0.35*(0.5 + 0.5*n.y)
                                          + 0.55*clamp(0.5 + 0.5*dot(n, -primaryRay.dir), 0., 1.));
        if(mode == 1){ return lit; }                                   // lit preview

        return focusPreview(lit, path.ray.pos);
    }

    // --- views of the march (cost heatmap, DE quality)
    vec3 hitPos;
    int steps;
    float total;
    bool analytic;
    bool hit = dbgMarch(primaryRay, hitPos, steps, total, analytic);
    if(hit){ firstHit = total; }

    if(mode == 3){                     // cost heatmap; magenta flags rays that ran out of steps
        if(!hit && total < maxDist*0.99){ return vec3(1.0, 0.1, 0.85); }
        return dbgHeat(float(steps) / max(dbgHeatScale, 1.));
    }

    // mode 4: DE quality. green where |grad| is 1, toward red as it strays
    if(!hit){ return vec3(0.02); }
    if(analytic){ return vec3(0.1, 0.9, 0.2); }
    sdfAll(hitPos);
    int id = surfaceID();
    if(id == ID_NONE) return vec3(1., 0., 1.);
    float dev = clamp(abs(dbgGradMag(id, hitPos) - 1.), 0., 1.);
    return mix(vec3(0.1, 0.9, 0.2), vec3(1.0, 0.15, 0.1), dev);
}
