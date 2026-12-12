//--- Objects, inner to outer -------------------------------------------

const int ID_CUBE = 0;

const int N_OBJ = 1;
float gSDF[N_OBJ];

float indexField_cube(vec3 q){
    return pow(1.0 + mass/max(length(q), 1e-4), 2.0);
}

//--- cube --------------------------------------------------------------

float sdf_cube(vec3 p){
    vec3 q = p;
    return boxDistance(q, vec3(1.8));
}

Material material_cube(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = indexField_cube(p);
    m.medium.absorb    = vec3(0.0);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_CUBE] = sdf_cube(p);
}

float sdfOf(int id, vec3 p){
    return sdf_cube(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    return material_cube(p, n);
}

bool isMedium(int id){ return id == ID_CUBE; }

float indexFieldOf(int id, vec3 p){
    if(id == ID_CUBE) return indexField_cube(p);
    return 1.0;
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_cube(p));
    return d;
}

float trace_Scene(Ray ray){
    return maxDist;  //nothing here is intersected exactly
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 0; }

void lightSphere(int i, out vec3 c, out float r){
    c = vec3(0.);
    r = 0.;
}
