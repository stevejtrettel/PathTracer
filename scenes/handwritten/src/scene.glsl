// A glazed ring on a matte floor, lit by the sky.
// Copy this folder and edit each object together with its material.

const int RING = 0;
const int N_OBJ = 1;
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

//--- Environment -------------------------------------------------------

// The floor has an ID for shading, but no entry in gSDF.
#define SCENE_ENVIRONMENT
const int FLOOR = N_OBJ;
const vec3 UP = vec3(0., 1., 0.);

int trace_Environment(Ray ray, inout float stop){
    float t = halfSpaceTrace(ray, vec3(0., -1.38, 0.), UP);
    if(t >= stop) return ID_NONE;
    stop = t;
    return FLOOR;
}

Surface environmentSurface(int id, vec3 p, out vec3 n){
    n = UP;
    Surface floorPaint = defaultSurface();
    floorPaint.diffuse = vec3(0.55, 0.50, 0.44);
    return floorPaint;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[RING] = sdf_ring(p);
}

float sdfOf(int id, vec3 p){
    return sdf_ring(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    return material_ring(p, n);
}

//--- Scene intersections -----------------------------------------------

// March the ring only as far as the exact floor intersection.
#define SCENE_MARCH
float sdf_Scene(vec3 p){
    return abs(sdf_ring(p));
}
