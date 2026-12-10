//--- the objects, inner to outer
const int ID_CUBE = 0;

const int N_OBJ = 1;
float gSDF[N_OBJ];


float indexField_cube(vec3 q){
    return pow(1.0 + mass/max(length(q), 1e-4), 2.0);
}


//--- cube --------------------------------------------------------------

const vec3 CUBE_P = vec3(0.0);

float sdf_cube(vec3 p){
    vec3 q = p - CUBE_P;
    return boxDistance(q, vec3(1.8));
}

Material material_cube(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = indexField_cube(p - CUBE_P);
    m.interior.absorb = vec3(0.0);
    return m;
}


//--- the lists ---------------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_CUBE] = sdf_cube(p);
}

float sdfOf(int id, vec3 p){
    return sdf_cube(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    return material_cube(p, n);
}

bool isMedium(int id){ return id == ID_CUBE; }

float indexFieldOf(int id, vec3 p){
    if(id == ID_CUBE){ return indexField_cube(p - CUBE_P); }
    return 1.0;
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;
    d = min(d, sdf_cube(p));
    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;

    return d;
}

int numLights(){ return 0; }

void lightSphere(int i, out vec3 c, out float r){
    c = vec3(0.); r = 0.;
}
