//-------------------------------------------------
// AIMING DIFFUSE BOUNCES AT THE LIGHTS  (docs/light-sampling-deferred.md)
//
// a diffuse bounce leaves in a random direction. in a room lit by a small
// bright sphere almost none of those reach the light, so the image is noisy.
//
// so half the time (AIM_PROB) the direction is aimed at one of the sphere
// lights instead: picked inside the cone the light fills, seen from here.
// the ray is then traced forward like any other.
//
// aiming changes how often each direction is chosen, so the path is
// weighted to make up for it:
//
//     w = (cos/π) / ( (1-AIM_PROB)·cos/π + AIM_PROB·mean_k cone_k )
//
// with cone_k = 1/(2π(1-cosMax)) inside light k's cone, else 0.
// with no lights, or aiming off, w = 1 and nothing changes.
//
// the lights are listed by the scene, which is compiled after this file.
//-------------------------------------------------

int  numLights();
void lightSphere(int i, out vec3 c, out float r);

const float AIM_PROB = 0.5;


//can light i be aimed at from p? (p is outside it, and it is not entirely
//below the surface.) gives the cone's axis and cos(half-angle).
bool aimCone(int i, vec3 p, vec3 n, out vec3 axis, out float cosMax){
    vec3 c; float r;
    lightSphere(i, c, r);
    vec3 d = c - p;
    float dist = length(d);
    if(dist <= 1.001*r){ return false; }
    axis = d/dist;
    float sinMax = r/dist;
    cosMax = sqrt(1. - sinMax*sinMax);
    return dot(axis, n) > -sinMax;
}


//the direction for a diffuse bounce. cosDir is the random direction scatter()
//already drew; u is a 2D sample for the cone. weights the path.
Vector aimDiffuse(inout Path path, Vector normal, Vector cosDir, vec2 u){
    //the "Aim at Lights" toggle on the Render tab
    if(!aimLights){ return cosDir; }

    vec3 p = normal.pos, n = normal.dir;

    //how many lights can be aimed at from here
    int K = 0;
    vec3 axis; float cosMax;
    for(int i = 0; i < numLights(); i++){
        if(aimCone(i, p, n, axis, cosMax)){ K++; }
    }
    if(K == 0){ return cosDir; }

    //aim at one of them, or keep the random direction
    Vector w = cosDir;
    if(randomFloat() < AIM_PROB){
        int pick = min(int(randomFloat()*float(K)), K-1);
        int k = 0;
        for(int i = 0; i < numLights(); i++){
            if(!aimCone(i, p, n, axis, cosMax)){ continue; }
            if(k == pick){
                float cosT = 1. - u.x*(1. - cosMax);
                float sinT = sqrt(max(1. - cosT*cosT, 0.));
                float phi  = 2.*PI*u.y;
                vec3 t1; vec3 t2;
                tangentFrame(axis, t1, t2);
                w = Vector(p, normalize(cosT*axis + sinT*(cos(phi)*t1 + sin(phi)*t2)));
                break;
            }
            k++;
        }
    }

    //the weight
    float cosW = vDot(w, normal);
    if(cosW <= 0.){ path.light = vec3(0.); return w; }   //aimed below the surface
    float lobe = cosW/PI;
    float cone = 0.;
    for(int i = 0; i < numLights(); i++){
        if(aimCone(i, p, n, axis, cosMax) && dot(w.dir, axis) >= cosMax - 1e-6){
            cone += 1./(2.*PI*(1. - cosMax));
        }
    }
    cone /= float(K);
    float weight = lobe / ((1. - AIM_PROB)*lobe + AIM_PROB*cone);
    path.light *= weight;
    //an aimed ray has a small weight. roulette must not kill it for that,
    //so it is told the weight and leaves it out
    path.rrWeight = weight;
    return w;
}
