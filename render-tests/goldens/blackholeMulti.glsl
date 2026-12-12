//--- Objects, inner to outer -------------------------------------------

const int ID_SPACE = 0;

const int N_OBJ = 1;
float gSDF[N_OBJ];

float indexField_space(vec3 q){
    return pow(1.0
                    + mass/max(length(q - vec3( 0.00,  2.50, 0.0)), 1e-4)
                    + mass/max(length(q - vec3(-2.17, -1.25, 0.0)), 1e-4)
                    + mass/max(length(q - vec3( 2.17, -1.25, 0.0)), 1e-4), 2.0);
}

//--- space -------------------------------------------------------------

float sdf_space(vec3 p){
    vec3 q = p;
    return ballDistance(q, 40.0);
}

Material material_space(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = indexField_space(p);
    m.medium.absorb    = vec3(0.0);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_SPACE] = sdf_space(p);
}

float sdfOf(int id, vec3 p){
    return sdf_space(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    return material_space(p, n);
}

bool isMedium(int id){ return id == ID_SPACE; }

float indexFieldOf(int id, vec3 p){
    if(id == ID_SPACE) return indexField_space(p);
    return 1.0;
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_space(p));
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
