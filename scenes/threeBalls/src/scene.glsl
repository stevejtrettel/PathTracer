// Three unit balls on the plane y = 0, lit by the sky.

const int MATTE = 0;
const int METAL = 1;
const int GLASS = 2;
const int FLOOR = 3;

const int N_OBJ = 3;
float gSDF[N_OBJ];

const vec3 matteCenter = vec3(-2.25, 1.,  0.);
const vec3 metalCenter = vec3( 0.00, 1., -0.6);
const vec3 glassCenter = vec3( 2.25, 1.,  0.);

// The floor supplies a hit and a normal without a distance field.
#define SCENE_ENVIRONMENT
int trace_Environment(Ray ray, inout float stop){
    float t = halfSpaceTrace(ray, vec3(0.), vec3(0., 1., 0.));
    if(t >= stop) return ID_NONE;
    stop = t;
    return FLOOR;
}

Surface environmentSurface(int id, vec3 p, out vec3 n){
    n = vec3(0., 1., 0.);
    Surface paint = defaultSurface();
    paint.diffuse = vec3(0.55, 0.52, 0.47);
    return paint;
}

// The tracer uses distances to identify the surface and find its normal.
float sdfOf(int id, vec3 p){
    if(id == MATTE) return length(p - matteCenter) - 1.;
    if(id == METAL) return length(p - metalCenter) - 1.;
    return length(p - glassCenter) - 1.;
}

// Use the unsigned gap to the nearest wall, including inside glass.
#define SCENE_MARCH
float sdf_Scene(vec3 p){
    return min(abs(sdfOf(MATTE, p)), min(abs(sdfOf(METAL, p)), abs(sdfOf(GLASS, p))));
}

void sdfAll(vec3 p){
    gSDF[MATTE] = sdfOf(MATTE, p);
    gSDF[METAL] = sdfOf(METAL, p);
    gSDF[GLASS] = sdfOf(GLASS, p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    Material m = defaultMaterial();

    if(id == MATTE){
        m.surface.diffuse = vec3(0.75, 0.09, 0.035);
    }
    if(id == METAL){
        m.surface.gloss = 1.;
        m.surface.specular = vec3(1., 0.766, 0.336);  // gold
        m.surface.roughness = 0.04;
    }
    if(id == GLASS){
        m.surface.transmit = 1.;
        m.medium.ior = 1.5;
        m.medium.absorb = vec3(0.6, 0.08, 0.12);
    }
    return m;
}
