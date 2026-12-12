//--- library: glsl/shapes/fractals/apollonian.glsl ---
//----------------------------------------------------------------------------
// apollonian: an Apollonian gasket (after evilryu and mla). It repeats a fold
// into cubes and a sphere inversion, and an outer inversion makes the
// space-filling result a bounded object. `r2` deforms it: about 0.9 to 1.3.
//
// Has an orbit trap for colouring: a material may read `orbitTrapData`
// (docs/shape-data.md).
//----------------------------------------------------------------------------


//the gasket: fold into cubes of side 2, invert in a sphere of radius² r2, and
//keep track of the scale. `orb` is the orbit trap: the min of |p| and |p|².
float apo_gasket(vec3 p, float r2, out vec4 orb){
    float scale = 1.0;
    orb = vec4(1000.0);
    for(int i = 0; i < 10; i++){
        p -= 2.0*round(0.5*p);
        float p2 = dot(p, p);
        orb = min(orb, vec4(abs(p), p2));
        float k = r2/p2;
        p     *= k;
        scale *= k;
    }
    float res = min(abs(p.z)+abs(p.x), min(abs(p.x)+abs(p.y), abs(p.y)+abs(p.z)));
    return res/scale;
}

//the outer inversion, which makes the space-filling gasket a bounded object
float apo_map(vec3 p, float r2, out vec4 orb){
    float s = 4.0/dot(p, p);
    p *= s;
    p += vec3(1.0);
    return 0.25 * apo_gasket(p, r2, orb) / s;
}


// p is in the gasket's own coordinates
float apollonianDistance(vec3 p, float r2){
    vec4 orb;
    return apo_map(p, r2, orb);
}

// the orbit trap at a point
vec4 apollonianOrbitTrapData(vec3 q, float r2){
    vec4 orb;
    apo_map(q, r2, orb);
    return orb;
}

// the outer inversion keeps the gasket near the origin
float apollonianBound(vec3 p){
    return length(p) - 6.0;
}

vec3 trapColor(vec4 trap){
    float c0   = pow(clamp(trap.w, 0.0, 1.0), 2.0);
    vec3  col1 = mix(vec3(1.0), vec3(0.4, 0.0, 0.0), clamp(3.5*trap.y, 0.0, 1.0));
    vec3  col0 = c0 * vec3(0.0, 1.0, 1.0);
    return clamp(col1 - col0, 0.0, 1.0);
}

//--- Objects, inner to outer -------------------------------------------

const int ID_GASKET = 0;
const int ID_LIGHT = 1;

const int N_OBJ = 2;
float gSDF[N_OBJ];

//--- gasket ------------------------------------------------------------

float sdf_gasket(vec3 p){
    vec3 q = p;
    return apollonianDistance(q, morph);
}

float bound_gasket(vec3 p){
    vec3 q = p;
    return apollonianBound(q);
}

Material material_gasket(vec3 p, inout vec3 n){
    vec3 q = p;
    vec4 orbitTrapData = apollonianOrbitTrapData(q, morph);
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = trapColor(orbitTrapData);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.15;
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-3.4, 0.56, -2.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 0.6);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 0.6);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 24.0*vec3(1.0, 0.9, 0.7);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_GASKET] = sdf_gasket(p);
    gSDF[ID_LIGHT] = sdf_light(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_GASKET) return sdf_gasket(p);
    return sdf_light(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_GASKET) return material_gasket(p, n);
    return material_light(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_gasket = bound_gasket(p);
    d = min(d, (b_gasket > BOUND_MARGIN) ? b_gasket : sdf_gasket(p));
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
