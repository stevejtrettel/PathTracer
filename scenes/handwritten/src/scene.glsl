// A glazed ring on a matte floor, lit by the sky.
// Copy this folder and edit each object together with its material.

const int RING = 0;
const int FLOOR = 1;

const int N_OBJ = 2;
float gSDF[N_OBJ];

//--- Ring --------------------------------------------------------------

float sdf_ring(vec3 p){
    return torusDistance(p, 1., 0.38);
}

Material material_ring(vec3 p, inout vec3 n){
    Material m = defaultMaterial();
    m.surface.diffuse = ringColor;
    m.surface.gloss = 0.18;
    m.surface.roughness = 0.08;
    return m;
}

//--- Floor -------------------------------------------------------------

const vec3 FLOOR_POINT = vec3(0., -1.38, 0.);
const vec3 UP = vec3(0., 1., 0.);

float sdf_floor(vec3 p){
    return halfSpaceDistance(p - FLOOR_POINT, UP);
}

float trace_floor(Ray ray){
    return halfSpaceTrace(ray, FLOOR_POINT, UP);
}

Material material_floor(vec3 p, inout vec3 n){
    Material m = defaultMaterial();
    m.surface.diffuse = vec3(0.55, 0.50, 0.44);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[RING] = sdf_ring(p);
    gSDF[FLOOR] = sdf_floor(p);
}

float sdfOf(int id, vec3 p){
    if(id == RING) return sdf_ring(p);
    return sdf_floor(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == RING) return material_ring(p, n);
    return material_floor(p, n);
}

//--- Scene intersections -----------------------------------------------

// March the ring only as far as the exact floor intersection.
float sdf_Scene(vec3 p){
    return abs(sdf_ring(p));
}

float trace_Scene(Ray ray){
    return trace_floor(ray);
}

//--- Light aiming ------------------------------------------------------

// This scene has no sphere lights to aim at.
int numLights(){ return 0; }

void lightSphere(int i, out vec3 center, out float radius){
    center = vec3(0.);
    radius = 0.;
}
