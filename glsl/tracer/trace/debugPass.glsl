//-------------------------------------------------
// DEBUG PASS  (docs/debug-suite.md)
// quick views of the scene, for building and checking it.
// used in place of path tracing when uDebugMode is not 0. each is a single
// hit with no bouncing, so it is fast and has no noise.
//
//   views of the surface (through stepForward, so the real material + normal):
//     1 lit preview | 2 normals | 5 focus peaking
//   views of the march itself (through dbgMarch):
//     3 cost heatmap (magenta = ran out of steps) | 4 DE quality (|grad sdf|)
//-------------------------------------------------


// the size of the scene sdf's gradient at p. about 1 for a true distance
float dbgGradMag(vec3 p){
    const float e = 0.0006;
    return length(vec3(
        sdf_Scene(p + vec3(e,0,0)) - sdf_Scene(p - vec3(e,0,0)),
        sdf_Scene(p + vec3(0,e,0)) - sdf_Scene(p - vec3(0,e,0)),
        sdf_Scene(p + vec3(0,0,e)) - sdf_Scene(p - vec3(0,0,e))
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
    if(marchedHit){
        analytic = false;
        hitPos = ray.pos + total*ray.dir;
        return true;
    }
    if(stop < maxDist && total >= stop){
        analytic = true;
        total = stop;
        hitPos = ray.pos + stop*ray.dir;
        return true;
    }
    analytic = false;
    hitPos = ray.pos + total*ray.dir;
    return false;
}


vec3 debugPass(int mode, Path path, out float firstHit){
    Ray cam = path.ray;
    firstHit = 0.;

    //--- views of the surface (lit preview, normals, focus peaking)
    if(mode == 1 || mode == 2 || mode == 5){
        stepForward(path);
        if(path.keepGoing && !path.dat.isSky){ firstHit = path.distance; }
        if(path.dat.isSky){
            return (mode == 2) ? vec3(0.02) : getSky(cam.dir);
        }
        // a hit that no object claims is a bug in the scene: paint it magenta
        if(path.dat.hit == ID_NONE){ return vec3(1., 0., 1.); }

        vec3 n = path.dat.normal;
        if(mode == 2){ return 0.5 + 0.5*n; }                           // normals: xyz -> rgb

        vec3 lit = path.dat.surf.diffuse * (0.25 + 0.35*(0.5 + 0.5*n.y)
                                          + 0.55*clamp(0.5 + 0.5*dot(n, -cam.dir), 0., 1.));
        if(mode == 1){ return lit; }                                   // lit preview

        // mode 5: focus peaking. a gray preview, colored by how far each point
        // is from the focus plane: cyan = sharp, then green, yellow, and plain gray
        Camera camera = buildCamFromUniforms();
        float ad = focusError(camera.lens, toCameraFrame(camera.pose, path.ray.pos)) / max(dbgFocusBand, 0.0002);
        float gray = dot(lit, vec3(0.299, 0.587, 0.114));
        vec3  fcol; float amt;
        if(ad < 1.0)      { fcol = vec3(0.1, 1.0, 1.0);   amt = 0.75; } // cyan: sharp focus
        else if(ad < 2.5) { fcol = vec3(0.2, 1.0, 0.3);   amt = 0.55; } // green: near
        else if(ad < 5.0) { fcol = vec3(1.0, 0.9, 0.2);   amt = 0.38; } // yellow: mid
        else              { fcol = vec3(1.0, 0.35, 0.25); amt = 0.0;  } // out of focus: gray
        return mix(vec3(gray), fcol, amt);
    }

    //--- views of the march (cost heatmap, DE quality)
    vec3 hitPos; int steps; float total; bool analytic;
    bool hit = dbgMarch(cam, hitPos, steps, total, analytic);
    if(hit){ firstHit = total; }

    if(mode == 3){                     // cost heatmap; magenta flags rays that ran out of steps
        if(!hit && total < maxDist*0.99){ return vec3(1.0, 0.1, 0.85); }
        return dbgHeat(float(steps) / max(dbgHeatScale, 1.));
    }

    // mode 4: DE quality. green where |grad| is 1, toward red as it strays
    if(!hit){ return vec3(0.02); }
    if(analytic){ return vec3(0.1, 0.9, 0.2); }
    float dev = clamp(abs(dbgGradMag(hitPos) - 1.), 0., 1.);
    return mix(vec3(0.1, 0.9, 0.2), vec3(1.0, 0.15, 0.1), dev);
}
