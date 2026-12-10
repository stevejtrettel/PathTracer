//--- the objects, inner to outer
const int ID_BUBBLE = 0;
const int ID_BALL = 1;

const int N_OBJ = 2;
float gSDF[N_OBJ];


//--- bubble ------------------------------------------------------------

const vec3 BUBBLE_P = vec3(1.6, 1.3, -1.2);

float sdf_bubble(vec3 p){
    vec3 q = p - BUBBLE_P;
    return sphereDistance(q, 1.3);
}

float trace_bubble(Vector tv){
    return sphereTrace(tv, BUBBLE_P, 1.3);
}

Material material_bubble(vec3 p, inout Vector n, bool front){
    if(front){
        Material m = defaultMaterial();
        m.surf.transmitTint = frontTint;
        m.surf.roughness    = 0.04;
        m.surf.gloss        = sheetGloss;
        m.surf.transmit     = 1.0;
        return m;
    }
    Material m = defaultMaterial();
    m.surf.transmitTint = backTint;
    m.surf.roughness    = 0.04;
    m.surf.gloss        = sheetGloss;
    m.surf.transmit     = 1.0;
    return m;
}


//--- ball --------------------------------------------------------------

const vec3 BALL_P = vec3(-1.6, 1.3, -1.2);

float sdf_ball(vec3 p){
    vec3 q = p - BALL_P;
    return sphereDistance(q, 1.3);
}

float trace_ball(Vector tv){
    return sphereTrace(tv, BALL_P, 1.3);
}

Material material_ball(vec3 p, inout Vector n){
    Material m = defaultMaterial();  //glass
    m.surf.transmit   = 1.0;
    m.interior.ior    = ballIOR;
    m.interior.absorb = absorbFor(vec3(0.8, 0.88, 0.92), 2.0);
    return m;
}


//--- the lists ---------------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_BUBBLE] = sdf_bubble(p);
    gSDF[ID_BALL] = sdf_ball(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_BUBBLE){ return sdf_bubble(p); }
    return sdf_ball(p);
}

bool isSheet(int id){ return id == ID_BUBBLE; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_BUBBLE){ return material_bubble(p, n, front); }
    return material_ball(p, n);
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;

    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_bubble(tv));
    d = min(d, trace_ball(tv));
    return d;
}

int numLights(){ return 0; }

void lightSphere(int i, out vec3 c, out float r){
    c = vec3(0.); r = 0.;
}
