//--- library: glsl/shapes/fractals/breathe.glsl ---
//----------------------------------------------------------------------------
// breathe: an iterated fold-and-rotate fractal (after Connor Bell), with a
// hollow in the middle.
//
// The rotation angles at each iteration depend on `time` and on the point's
// distance from the origin. So `time` does not spin the shape: it moves a
// deformation through it. time is in [0,1], and 0.5 is the original's still.
//
// The form is not centred on its origin: breathe_de shifts and rotates the
// point first. Place it by eye. It has no bound for the same reason.
//
// Has an orbit trap for colouring: a material may read `orbitTrapData`
// (docs/shape-data.md).
//----------------------------------------------------------------------------


// the shape's constants, from the original shadertoy
const vec3  BR_ROT_PHASE   = vec3(0.591, 0.366, 0.5005);
const vec3  BR_ANIM_PHASE  = vec3(-0.42, 0.33, 0.0);
const vec3  BR_OFFSET      = vec3(0.66, 0.37, 0.18);
const vec3  BR_ANIM_AMP    = vec3(-0.02, 0.02, -0.06) * 3.0;
const float BR_SPACE_FREQ  = 0.06;
const float BR_START_SCALE = 1.5;
const float BR_PLACE_SCALE = 0.3;
const int   BR_ITERATIONS  = 20;

// the estimate is too large, so the march steps by this fraction of it.
// Chosen by eye; the original used 0.5.
const float BR_FUDGE = 0.6;


//the estimate. Also fills the orbit trap, a min over the iterates.
float breathe_de(vec3 p, float time, out float trap){
    p.y += 0.12;
    p.yz = rot2(0.75)*p.yz;
    p /= BR_PLACE_SCALE;
    vec3 pp = p;

    float scale = BR_START_SCALE;
    float len   = length(p)*BR_SPACE_FREQ*2.0;
    float phase = time*PI*2.0 + len*-5.0;

    //the rotation at each iteration: it varies in space (len) and in time
    vec3 anim = len + BR_ROT_PHASE*PI*2.0 + sin(phase + BR_ANIM_PHASE*PI*2.0)*BR_ANIM_AMP;

    trap = 1e20;
    for(int i = 0; i < BR_ITERATIONS; i++){
        p.xz = abs(p.zx);
        p    = p*scale - BR_OFFSET;
        p.xz = rot2(anim.x)*p.xz;
        p.yz = rot2(anim.y)*p.yz;
        p.xy = rot2(anim.z)*p.xy;
        trap = min(trap, length(p) - scale);
    }

    float d = length(p)*pow(scale, -float(BR_ITERATIONS));

    //remove an ellipsoid from the middle. The second argument is positive
    //inside the ellipsoid, so the form is hollow there. This is not a clip:
    //the outer extent comes from the iteration.
    d = smax(d, -(length(pp*vec3(1.0, 1.0, 0.75)) - 0.4), 0.1);
    return d*BR_PLACE_SCALE;
}


// p is in the form's own coordinates. `time` in [0,1] is one cycle.
float breatheDistance(vec3 p, float time){
    float trap;
    return BR_FUDGE*breathe_de(p, time, trap);
}


// the orbit trap: the min of |iterate| - scale over the orbit
float breatheOrbitTrapData(vec3 p, float time){
    float trap;
    breathe_de(p, time, trap);
    return trap;
}

// There is no bound. The ellipsoid above is a hollow, not a container, and
// the outer extent would have to be measured.

//--- Objects, inner to outer -------------------------------------------

const int ID_FORM = 0;
const int ID_LIGHT = 1;

const int N_OBJ = 2;
float gSDF[N_OBJ];

//--- form --------------------------------------------------------------

float sdf_form(vec3 p){
    vec3 q = p;
    return breatheDistance(q, breath);
}

Material material_form(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.85, 0.62, 0.52);
    m.surface.roughness = 0.09;
    m.surface.gloss     = 0.15;
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-1.5, 1.5, -0.8);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 0.6);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 0.6);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 20.0*vec3(1.0, 0.85, 0.7);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_FORM] = sdf_form(p);
    gSDF[ID_LIGHT] = sdf_light(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_FORM) return sdf_form(p);
    return sdf_light(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_FORM) return material_form(p, n);
    return material_light(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_form(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_light(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LIGHT_P; r = 0.6;
}
