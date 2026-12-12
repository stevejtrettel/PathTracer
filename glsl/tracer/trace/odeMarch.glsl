// ODE MARCH — light that curves  (docs/curved-light-blackhole.md)
//
// inside an object whose index of refraction n varies with position, a ray
// is not a straight line. stepForward comes here for such an object, and
// this follows the ray to the next surface.
//
// the ray is a solution of Hamilton's equations for H = ½(|T|² − n²), with
// T = n·(unit tangent):   dr/dt = T,   dT/dt = n·∇n.
// they are stepped with leapfrog (kick-drift-kick), which keeps |T| close to n.
// since n = √(g_space/g_time) for a static metric, this also does black holes.
//
// the scene supplies, for each object:
//     bool  isMedium(int id);              does light curve inside it?
//     float indexFieldOf(int id, vec3 p);  its index n(p). 1.0 = vacuum
//
// the index must be smooth, and must keep going a little past the object's
// own surface (do not clamp it to 1 there): its gradient is taken by
// differences. the object's sdf is what stops the curving at the surface.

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

float odeIndex(int region, vec3 p){ return max(indexFieldOf(region, p), 1e-3); }   // kept above 0

// the force n·∇n = ½∇(n²), by central differences at spacing eps.
// (odeMarch makes eps grow with the step: far from anything n barely
// changes, and a tiny eps would measure only rounding error)
vec3 odeForce(int region, vec3 p, float eps){
    vec2 e = vec2(eps, 0.);
    vec3 g = vec3(
        odeIndex(region, p+e.xyy) - odeIndex(region, p-e.xyy),
        odeIndex(region, p+e.yxy) - odeIndex(region, p-e.yxy),
        odeIndex(region, p+e.yyx) - odeIndex(region, p-e.yyx)
    ) / (2.*eps);
    return odeIndex(region, p) * g;
}

// Choose the distance to travel before evaluating the force again.
float odeStepSize(float ds, float forceChange, float n, vec3 force, float surfaceDist){

    // Grow in a steady field and shrink where the force changes quickly.
    // On the first step we have no previous force to compare with.
    if(forceChange >= 0.){
        float scale = ODE_FTOL / max(forceChange, 1e-9);
        ds *= clamp(scale, 0.5, 2.);
    }

    // Limit the fractional change in n. The force is n times its gradient.
    float gradN = length(force) / n;
    ds = min(ds, ODE_DTOL * n / max(gradN, 1e-6));

    // Slow down near a surface, leaving enough room to cross it.
    return min(ds, max(surfaceDist, ODE_DS_MIN));
}

// follow path.ray along its curve to the next surface. like the straight
// case in stepForward, it sets path.distance (the length of the curve) and
// path.hit.isSky, or keepGoing=false if the ray is captured.
void odeMarch(inout Path path){

    int region = path.region;
    vec3 pos = path.ray.pos;
    vec3 momentum = odeIndex(region, pos) * path.ray.dir;
    vec3 force = odeForce(region, pos, ODE_GRAD_EPS);

    float arcLength = 0.;
    float sd = sdf_Scene(pos);
    float startSign = sign(sd);
    float surfaceDist = abs(sd);
    float nextStep = ODE_STEP;
    float forceChange = -1.;  // no previous step yet

    for(int i = 0; i < maxMarchSteps; i++){

        float n = odeIndex(region, pos);

        // captured: the index blows up at a black hole. stop the ray there
        if(n > ODE_CAPTURE){
            path.keepGoing = false;
            return;
        }

        float ds = odeStepSize(nextStep, forceChange, n, force, surfaceDist);
        float h = ds / n;

        // --- kick-drift-kick -------------------------------------------------
        vec3 posBefore = pos;
        vec3 forceBefore = force;
        momentum += 0.5*h*force;          // half kick
        pos += h*momentum;                // drift
        force = odeForce(region, pos, max(ODE_GRAD_EPS, 0.1*ds));
        momentum += 0.5*h*force;          // half kick

        // Estimate the next step size from the updated momentum.
        nextStep = length(momentum)*h;
        forceChange = length(force - forceBefore) / max(length(forceBefore), 1e-12);

        vec3 dir = normalize(momentum);

        // reached the next surface? (the scene sdf changed sign)
        sd = sdf_Scene(pos);
        if(startSign * sd < 0.){
            // the step crossed the surface: halve it until we are close
            // enough for readSurface to find the surface
            vec3 a = posBefore;  // incoming side
            vec3 b = pos;        // far side
            for(int k = 0; k < 8; k++){
                vec3 m = 0.5*(a + b);
                if(startSign * sdf_Scene(m) < 0.) b = m;
                else a = m;
            }
            path.ray = Ray(a, dir);
            // Only the part up to the boundary is inside this medium.
            path.distance = arcLength + length(a - posBefore);
            path.hit.isSky = false;
            return;
        }

        arcLength += length(pos - posBefore);
        path.ray = Ray(pos, dir);
        surfaceDist = abs(sd);

        if(length(pos) > maxDist){ break; }  // escaped to infinity
    }

    // ran out of steps or escaped: treat as sky
    path.distance = arcLength;
    path.hit.isSky = true;
}
