//-------------------------------------------------
// ODE MARCH — light that curves  (docs/curved-light-blackhole.md)
//
// inside an object whose index of refraction n varies with position, a ray
// is not a straight line. stepForward comes here for such an object, and
// this follows the ray to the next surface.
//
// the ray is a solution of Hamilton's equations for H = ½(|T|² − n²), with
// T = n·(unit tangent):   dr/dt = T,   dT/dt = n·∇n.
// they are stepped with leapfrog (kick-drift-kick), which keeps |T| = n.
// since n = √(g_space/g_time) for a static metric, this also does black holes.
//
// the scene supplies, for each object:
//     bool  isMedium(int id);              does light curve inside it?
//     float indexFieldOf(int id, vec3 p);  its index n(p). 1.0 = vacuum
//
// the index must be smooth, and must keep going a little past the object's
// own surface (do not clamp it to 1 there): its gradient is taken by
// differences. the object's sdf is what stops the curving at the surface.
//-------------------------------------------------

#ifndef ODE_STEP
#define ODE_STEP 0.03          // the first step length; it adapts from there
#endif
#ifndef ODE_FTOL
#define ODE_FTOL 0.05          // how much the force n·∇n may change per step
#endif
#ifndef ODE_GRAD_EPS
#define ODE_GRAD_EPS 0.002     // smallest spacing for the differences that give ∇n
#endif
#ifndef ODE_CAPTURE
#define ODE_CAPTURE 50.        // n above this = captured by a black hole
#endif
#ifndef ODE_DTOL
#define ODE_DTOL 0.05          // how much n may change per step, as a fraction
#endif
#ifndef ODE_DS_MIN
#define ODE_DS_MIN 0.02        // smallest step near a surface, so a ray can still cross it
#endif


// a scene with no such object gets these
#ifndef SCENE_HAS_MEDIA
bool  isMedium(int id){ return false; }
float indexFieldOf(int id, vec3 p){ return 1.; }
#endif

float odeIndex(int reg, vec3 p){ return max(indexFieldOf(reg, p), 1e-3); }   // kept above 0

// the force n·∇n = ½∇(n²), by central differences at spacing eps.
// (odeMarch makes eps grow with the step: far from anything n barely
// changes, and a tiny eps would measure only rounding error)
vec3 odeForce(int reg, vec3 p, float eps){
    vec2 e = vec2(eps, 0.);
    vec3 g = vec3(
        odeIndex(reg, p+e.xyy) - odeIndex(reg, p-e.xyy),
        odeIndex(reg, p+e.yxy) - odeIndex(reg, p-e.yxy),
        odeIndex(reg, p+e.yyx) - odeIndex(reg, p-e.yyx)
    ) / (2.*eps);
    return odeIndex(reg, p) * g;
}

// follow path.tv along its curve to the next surface. like the straight
// case in stepForward, it sets path.distance (the length of the curve) and
// path.dat.isSky, or keepGoing=false if the ray is captured.
void odeMarch(inout Path path){

    // mom is the momentum T = n·(unit tangent), so |mom| = n
    int  reg = path.region;                       // the object we are inside
    vec3 r   = path.tv.pos;
    vec3 mom = odeIndex(reg, r) * path.tv.dir;
    float arc = 0.;
    float sd0 = sdf_Scene(path.tv);
    float startSgn = sign(sd0);                   // the side we start on
    float surf = abs(sd0);                        // distance to the nearest surface
    vec3 force = odeForce(reg, r, ODE_GRAD_EPS);
    float ds   = ODE_STEP;                        // step length, adapted every step
    float dF   = -1.;                             // how much the force changed over the last step (none yet)

    for(int i = 0; i < maxMarchSteps; i++){

        float n = odeIndex(reg, r);

        // captured: the index blows up at a black hole. stop the ray there
        if(n > ODE_CAPTURE){
            path.keepGoing = false;
            return;
        }

        // --- the step length ds (and h = ds/n) ----------------------------
        // (1) grow the step (at most x2) where the force barely changed over
        //     the last one, shrink it (at most x1/2) where it changed a lot
        // (2) n may change by at most ODE_DTOL per step
        // (3) never step further than the nearest surface (with a small floor)
        if(dF >= 0.){ ds *= clamp(ODE_FTOL / max(dF, 1e-9), 0.5, 2.); }
        float gradN = length(force) / max(n, 1e-6);
        ds = min(ds, ODE_DTOL * n / max(gradN, 1e-6));
        ds = min(ds, max(surf, ODE_DS_MIN));
        float h = ds / n;

        // --- kick-drift-kick -------------------------------------------------
        vec3 rBefore = r;
        vec3 forceBefore = force;
        mom += 0.5*h*force;          // half kick
        r  += h*mom;                 // drift
        force = odeForce(reg, r, max(ODE_GRAD_EPS, 0.1*ds));   // force at the new r
        mom += 0.5*h*force;          // half kick
        arc += length(mom)*h;
        ds = length(mom)*h;          // the step actually taken
        dF = length(force - forceBefore) / max(length(forceBefore), 1e-12);

        vec3 dir = normalize(mom);

        // reached the next surface? (the scene sdf changed sign)
        float sd = sdf_Scene(Vector(r, dir));
        if(startSgn * sd < 0.){
            // the step crossed the surface: halve it until we are close
            // enough for setData_Scene to find the surface
            vec3 a = rBefore, b = r;                   // a = the side we started on, b = across
            for(int k = 0; k < 8; k++){
                vec3 m = 0.5*(a + b);
                if(startSgn * sdf_Scene(Vector(m, dir)) < 0.) b = m; else a = m;
            }
            path.tv = Vector(a, dir);                  // just short of the surface
            path.distance  = arc;
            path.dat.isSky = false;
            return;
        }

        path.tv = Vector(r, dir);
        surf = abs(sd);

        if(length(r) > maxDist){ break; }  // escaped to infinity
    }

    // ran out of steps or escaped: treat as sky
    path.distance  = arc;
    path.dat.isSky = true;
}
