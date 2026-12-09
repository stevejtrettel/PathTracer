//-------------------------------------------------
// DEBUG PASS  (docs/debug-suite.md)
// quick views of the scene, for building and checking it.
// used in place of path tracing when uDebugMode is not 0. each is a single
// hit with no bouncing, so it is fast and has no noise.
//
//   views of the surface (through stepForward, so the real material + normal):
//     1 normals | 4 depth | 6 albedo | 7 lit preview | 8 focus peaking
//   views of the march itself (through dbgMarch):
//     2 cost heatmap | 3 DE quality | 5 overstep / convergence
//   9 bound shells: the bounding volumes themselves
//-------------------------------------------------


// the normal of the scene sdf at p, by differences
vec3 dbgNormal(vec3 p, vec3 dir){
    const float e = 0.0006;
    vec2 k = vec2(1.,-1.);
    return normalize(
        k.xyy*sdf_Scene(Vector(p + k.xyy*e, dir)) +
        k.yyx*sdf_Scene(Vector(p + k.yyx*e, dir)) +
        k.yxy*sdf_Scene(Vector(p + k.yxy*e, dir)) +
        k.xxx*sdf_Scene(Vector(p + k.xxx*e, dir))
    );
}


// the size of the scene sdf's gradient at p. about 1 for a true distance
float dbgGradMag(vec3 p, vec3 dir){
    const float e = 0.0006;
    return length(vec3(
        sdf_Scene(Vector(p+vec3(e,0,0), dir)) - sdf_Scene(Vector(p-vec3(e,0,0), dir)),
        sdf_Scene(Vector(p+vec3(0,e,0), dir)) - sdf_Scene(Vector(p-vec3(0,e,0), dir)),
        sdf_Scene(Vector(p+vec3(0,0,e), dir)) - sdf_Scene(Vector(p-vec3(0,0,e), dir))
    )) / (2.*e);
}


// black -> red -> yellow -> white ramp for the cost heatmap
vec3 dbgHeat(float t){
    t = clamp(t, 0., 1.);
    return clamp(vec3(3.*t, 3.*t-1., 3.*t-2.), 0., 1.);
}


// clay shading from a normal: ambient + hemisphere fill + headlight key
vec3 dbgClay(vec3 base, vec3 n, vec3 rayDir){
    float key  = clamp(0.5 + 0.5*dot(n, -rayDir), 0., 1.);
    float fill = 0.5 + 0.5*n.y;
    return clamp(base * (0.25 + 0.3*fill + 0.6*key), 0., 1.);
}


// the first hit of a ray, as stepForward finds it: the same loop as
// raymarch(), but also counting its steps and saying whether the hit was a
// marched surface or an exact one. keep it in step with raymarch.glsl.
bool dbgMarch(Vector tv, out vec3 hitPos, out int steps, out float total, out bool analytic){
    float stop = trace_Scene(tv);        // nearest exact surface (or maxDist)
    float t = 0.;
    float prevRadius = 0.;
    float stepLength = 0.;
    float sgn = (sdf_Scene(tv) < 0.) ? -1. : 1.;
    steps = 0;
    analytic = false;
    for(int i = 0; i < maxMarchSteps; i++){
        steps = i + 1;
        float raw = sdf_Scene(tv);
        float radius = abs(raw);
        float signedRadius = sgn * raw;

        bool sorFail = (MARCH_RELAX > 1.) && (prevRadius + radius < stepLength);
        stepLength = sorFail ? (prevRadius - stepLength) : (signedRadius * MARCH_RELAX);
        prevRadius = radius;
        float eps = EPSILON * (1. + MARCH_CONE * t);

        if(!sorFail && radius < eps){ hitPos = tv.pos; total = t; return true; }   // a marched hit
        if(!sorFail && t + radius >= stop){                                       // the exact surface is first
            analytic = true;
            flow(tv, stop - t);
            hitPos = tv.pos; total = stop; return true;
        }
        if(t + stepLength > stop){ stepLength = signedRadius; }                   // the safe step near the stop
        t += stepLength;
        if(t > maxDist){ break; }
        flow(tv, stepLength);
    }
    hitPos = tv.pos; total = t; return false;
}


vec3 debugPass(int mode, Path path){
    Vector cam = path.tv;              // the camera ray

    //--- BOUND SHELLS
    if(mode == 9){
        Vector tv = cam;
        vec3 hitPos; int steps; float total; bool analytic;
        if(!dbgMarch(tv, hitPos, steps, total, analytic)){ return getSky(cam.dir); }
        //exact surfaces are not shells: show them as a dim backdrop
        if(analytic){ return vec3(0.06); }
        return dbgClay(vec3(0.45, 0.6, 0.9), dbgNormal(hitPos, cam.dir), cam.dir);  // bluish shells
    }

    //--- views of the surface
    if(mode == 1 || mode == 4 || mode == 6 || mode == 7 || mode == 8){
        stepForward(path);
        if(path.dat.isSky){
            return (mode == 7 || mode == 8) ? getSky(cam.dir) : vec3(0.02);   // lit and focus show the sky
        }
        // a hit that no object claims is a bug in the scene: paint it magenta
        if(path.dat.hit == ID_NONE){ return vec3(1., 0., 1.); }
        vec3 n = path.dat.normal.dir;
        if(mode == 1){ return 0.5 + 0.5*n; }                           // normals: xyz -> rgb
        if(mode == 4){ return vec3(exp(-0.15 * path.totalDistance)); } // depth: near = bright
        vec3 albedo = path.dat.surf.diffuse;
        if(mode == 6){ return albedo; }                                // albedo

        vec3 lit = albedo * (0.25 + 0.35*(0.5+0.5*n.y)
                             + 0.55*clamp(0.5+0.5*dot(n, -cam.dir), 0., 1.));  // cheap shading
        if(mode == 7){ return lit; }                                   // lit preview
        // mode 8: focus peaking. a gray preview, colored by how far each point
        // is from being in focus: cyan = sharp, then green, yellow, and plain gray
        Camera camera = buildCamFromUniforms();
        float ad = focusError(camera.lens, toCameraFrame(camera.pose, path.tv.pos)) / max(dbgFocusBand, 0.0002);
        float gray = dot(lit, vec3(0.299, 0.587, 0.114));
        vec3  fcol; float amt;                              // the color, and how much of it
        if(ad < 1.0)      { fcol = vec3(0.1, 1.0, 1.0);  amt = 0.75; }  // cyan: sharp focus
        else if(ad < 2.5) { fcol = vec3(0.2, 1.0, 0.3);  amt = 0.55; }  // green: near
        else if(ad < 5.0) { fcol = vec3(1.0, 0.9, 0.2);  amt = 0.38; }  // yellow: mid
        else              { fcol = vec3(1.0, 0.35, 0.25); amt = 0.0; }   // out of focus: plain gray
        return mix(vec3(gray), fcol, amt);
    }

    //--- views of the march
    Vector tv = cam;
    vec3 hitPos; int steps; float total; bool analytic;
    bool hit = dbgMarch(tv, hitPos, steps, total, analytic);

    if(mode == 2){                     // cost heatmap: how many steps the march took
        return dbgHeat(float(steps) / max(dbgHeatScale, 1.));
    }
    if(mode == 5){                     // where marching fails
        if(hit)                  return vec3(0.12, 0.5, 0.16);   // found a surface: green
        if(total < maxDist*0.99) return vec3(1.0, 0.12, 0.1);    // ran out of steps: red hole
        return vec3(0.02);                                       // escaped to infinity
    }
    // mode 3: DE quality. green where |grad| is 1, toward red as it strays
    if(!hit){ return vec3(0.02); }
    if(analytic){ return vec3(0.1, 0.9, 0.2); }
    float dev = clamp(abs(dbgGradMag(hitPos, cam.dir) - 1.), 0., 1.);
    return mix(vec3(0.1, 0.9, 0.2), vec3(1.0, 0.15, 0.1), dev);
}
