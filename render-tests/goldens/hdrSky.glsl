//--- the objects, inner to outer
const int ID_CHROMEBALL = 0;
const int ID_GLASSBALL = 1;
const int ID_GOLDBALL = 2;
const int ID_MATTEBALL = 3;
const int ID_GROUND = 4;

const int N_OBJ = 5;
float gSDF[N_OBJ];


//--- chromeBall --------------------------------------------------------

const vec3 CHROMEBALL_P = vec3(-3.3, 1.0, 0.0);

float sdf_chromeBall(vec3 p){
    vec3 q = p - CHROMEBALL_P;
    return sphereDistance(q, 1.0);
}

float trace_chromeBall(Vector tv){
    return sphereTrace(tv, CHROMEBALL_P, 1.0);
}

Material material_chromeBall(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //chrome
    m.surf.diffuse = vec3(0.55, 0.556, 0.554);
    m.surf.specular = vec3(0.55, 0.556, 0.554);
    m.surf.roughness = 0.02;
    m.surf.gloss = 1.0;
    return m;
}


//--- glassBall ---------------------------------------------------------

const vec3 GLASSBALL_P = vec3(-1.1, 1.0, 0.0);

float sdf_glassBall(vec3 p){
    vec3 q = p - GLASSBALL_P;
    return sphereDistance(q, 1.0);
}

float trace_glassBall(Vector tv){
    return sphereTrace(tv, GLASSBALL_P, 1.0);
}

Material material_glassBall(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.5;
    m.interior.absorb = absorbFor(vec3(0.94, 0.97, 0.98), 2.0);
    return m;
}


//--- goldBall ----------------------------------------------------------

const vec3 GOLDBALL_P = vec3(1.1, 1.0, 0.0);

float sdf_goldBall(vec3 p){
    vec3 q = p - GOLDBALL_P;
    return sphereDistance(q, 1.0);
}

float trace_goldBall(Vector tv){
    return sphereTrace(tv, GOLDBALL_P, 1.0);
}

Material material_goldBall(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gold
    m.surf.diffuse = vec3(1.0, 0.766, 0.336);
    m.surf.specular = vec3(1.0, 0.766, 0.336);
    m.surf.roughness = 0.25;
    m.surf.gloss = 1.0;
    return m;
}


//--- matteBall ---------------------------------------------------------

const vec3 MATTEBALL_P = vec3(3.3, 1.0, 0.0);

float sdf_matteBall(vec3 p){
    vec3 q = p - MATTEBALL_P;
    return sphereDistance(q, 1.0);
}

float trace_matteBall(Vector tv){
    return sphereTrace(tv, MATTEBALL_P, 1.0);
}

Material material_matteBall(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.8);
    return m;
}


//--- ground ------------------------------------------------------------

const vec3 GROUND_P = vec3(0.0);

float sdf_ground(vec3 p){
    vec3 q = p - GROUND_P;
    return planeDistance(q, vec3(0.0, 1.0, 0.0));
}

float trace_ground(Vector tv){
    return planeTrace(tv, GROUND_P, vec3(0.0, 1.0, 0.0));
}

Material material_ground(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.45);
    return m;
}


//--- the lists ---------------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_CHROMEBALL] = sdf_chromeBall(p);
    gSDF[ID_GLASSBALL] = sdf_glassBall(p);
    gSDF[ID_GOLDBALL] = sdf_goldBall(p);
    gSDF[ID_MATTEBALL] = sdf_matteBall(p);
    gSDF[ID_GROUND] = sdf_ground(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_CHROMEBALL){ return sdf_chromeBall(p); }
    if(id == ID_GLASSBALL){ return sdf_glassBall(p); }
    if(id == ID_GOLDBALL){ return sdf_goldBall(p); }
    if(id == ID_MATTEBALL){ return sdf_matteBall(p); }
    return sdf_ground(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_CHROMEBALL){ return material_chromeBall(p, n); }
    if(id == ID_GLASSBALL){ return material_glassBall(p, n); }
    if(id == ID_GOLDBALL){ return material_goldBall(p, n); }
    if(id == ID_MATTEBALL){ return material_matteBall(p, n); }
    return material_ground(p, n);
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;

    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_chromeBall(tv));
    d = min(d, trace_glassBall(tv));
    d = min(d, trace_goldBall(tv));
    d = min(d, trace_matteBall(tv));
    d = min(d, trace_ground(tv));
    return d;
}

int numLights(){ return 0; }

void lightSphere(int i, out vec3 c, out float r){
    c = vec3(0.); r = 0.;
}
