//--- Objects, inner to outer -------------------------------------------

const int ID_BUBBLE = 0;
const int ID_BALL = 1;

const int N_OBJ = 2;
float gSDF[N_OBJ];

//--- bubble ------------------------------------------------------------

const vec3 BUBBLE_P = vec3(1.6, 1.3, -1.2);

float sdf_bubble(vec3 p){
    vec3 q = p - BUBBLE_P;
    return ballDistance(q, 1.3);
}

float trace_bubble(Ray ray){
    return ballTrace(ray, BUBBLE_P, 1.3);
}

Material material_bubble(vec3 p, inout vec3 n, bool front){
    if(front){
        Material m = defaultMaterial();
        m.surface.diffuse   = frontTint;
        m.surface.roughness = 0.0016;
        m.surface.gloss     = sheetGloss;
        m.surface.transmit  = 1.0;
        return m;
    }
    Material m = defaultMaterial();
    m.surface.diffuse   = backTint;
    m.surface.roughness = 0.0016;
    m.surface.gloss     = sheetGloss;
    m.surface.transmit  = 1.0;
    return m;
}

//--- ball --------------------------------------------------------------

const vec3 BALL_P = vec3(-1.6, 1.3, -1.2);

float sdf_ball(vec3 p){
    vec3 q = p - BALL_P;
    return ballDistance(q, 1.3);
}

float trace_ball(Ray ray){
    return ballTrace(ray, BALL_P, 1.3);
}

Material material_ball(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = ballIOR;
    m.medium.absorb    = absorbFor(vec3(0.8, 0.88, 0.92), 2.0);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_BUBBLE] = abs(sdf_bubble(p));
    gSDF[ID_BALL] = sdf_ball(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_BUBBLE) return sdf_bubble(p);
    return sdf_ball(p);
}

bool isSheet(int id){ return id == ID_BUBBLE; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_BUBBLE) return material_bubble(p, n, front);
    return material_ball(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    return maxDist;  //nothing here is marched
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_bubble(ray));
    d = min(d, trace_ball(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 0; }

void lightSphere(int i, out vec3 c, out float r){
    c = vec3(0.);
    r = 0.;
}
