//-------------------------------------------------
// AIMING DIFFUSE BOUNCES AT THE LIGHTS  (docs/light-sampling-deferred.md)
//
// a diffuse bounce leaves in a random direction. in a room lit by a small
// bright sphere almost none of those reach the light, so the image is noisy.
//
// so half the time (AIM_PROB) the direction is changed to one aimed at a
// sphere light: picked inside the cone the light fills, seen from here.
// the ray is then traced forward like any other.
//
// aiming changes how often each direction is chosen, so the path is
// weighted to make up for it: how likely a plain bounce was to choose this
// direction, over how likely it is now.
//
// this is one step of the bounce loop (pathTrace.glsl), after roulette.
// taking that one line out turns aiming off entirely.
//
// the lights are listed by the scene, which is compiled after this file.
//-------------------------------------------------

int  numLights();
void lightSphere(int i, out vec3 c, out float r);

const float AIM_PROB = 0.5;


//the cone light i fills, seen from p: its axis and cos(half-angle).
//false if it cannot be aimed at: p is inside it, or it is entirely below
//the surface (whose normal is n).
bool lightCone(int i, vec3 p, vec3 n, out vec3 axis, out float cosMax){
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


void aimAtLights(inout Path path){

    //only a diffuse bounce, and only with the "Aim at Lights" toggle on
    if(!aimLights || path.type != 1 || !path.dat.render){ return; }
    int N = numLights();
    if(N == 0){ return; }

    vec3 p = path.tv.pos;
    vec3 n = path.dat.normal.dir;
    vec3 axis; float cosMax;

    //half the time: pick a light, and aim somewhere inside its cone
    if(randomFloat() < AIM_PROB){
        int pick = min(int(randomFloat()*float(N)), N-1);
        if(lightCone(pick, p, n, axis, cosMax)){
            vec2 u = randomVec2();
            float cosT = 1. - u.x*(1. - cosMax);
            float sinT = sqrt(max(1. - cosT*cosT, 0.));
            float phi  = 2.*PI*u.y;
            vec3 t1; vec3 t2;
            tangentFrame(axis, t1, t2);
            path.tv.dir = normalize(cosT*axis + sinT*(cos(phi)*t1 + sin(phi)*t2));
        }
    }

    //the weight, for whichever direction we ended up with.
    //a plain bounce chooses direction w with density  lobe = cos/π.
    //now w is chosen with density
    //     (1 - a·K)·lobe + a·(sum of 1/(cone's solid angle), over cones holding w)
    //where a = AIM_PROB/N and K is how many lights can be aimed at from here.
    vec3 w = path.tv.dir;
    float cosW = dot(w, n);
    if(cosW <= 0.){ path.light = vec3(0.); return; }   //aimed below the surface
    float lobe  = cosW/PI;
    float cones = 0.;
    float K     = 0.;
    for(int i = 0; i < N; i++){
        if(lightCone(i, p, n, axis, cosMax)){
            K += 1.;
            if(dot(w, axis) >= cosMax - 1e-6){ cones += 1./(2.*PI*(1. - cosMax)); }
        }
    }
    float a = AIM_PROB/float(N);
    path.light *= lobe / ((1. - a*K)*lobe + a*cones);
}
