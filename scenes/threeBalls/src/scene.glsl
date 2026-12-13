// Three unit balls on the plane y = 0, lit by the sky.

const int MATTE = 0;
const int METAL = 1;
const int GLASS = 2;
const int FLOOR = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

const vec3 matteCenter = vec3(-2.25, 1.,  0.);
const vec3 metalCenter = vec3( 0.00, 1., -0.6);
const vec3 glassCenter = vec3( 2.25, 1.,  0.);

// Solve |p + t v|² = 1 with p measured from the center and v a unit vector.
float hitBall(Ray ray, vec3 center){
    vec3 p = ray.pos - center;
    float b = dot(p, ray.dir);
    float c = dot(p, p) - 1.;
    float discriminant = b*b - c;
    if(discriminant < 0.) return maxDist;

    float s = sqrt(discriminant);
    float nearHit = -b - s;
    float farHit = -b + s;
    if(nearHit > 0.) return nearHit;
    if(farHit > 0.) return farHit;  // leaving the glass
    return maxDist;
}

// Solve y + t v.y = 0 for the floor.
float hitFloor(Ray ray){
    if(ray.dir.y == 0.) return maxDist;
    float t = -ray.pos.y / ray.dir.y;
    return t > 0. ? t : maxDist;
}

// Keep the closest hit.
float trace_Scene(Ray ray){
    float t = maxDist;
    t = min(t, hitBall(ray, matteCenter));
    t = min(t, hitBall(ray, metalCenter));
    t = min(t, hitBall(ray, glassCenter));
    t = min(t, hitFloor(ray));
    return t;
}

// Nothing to ray march.
float sdf_Scene(vec3 p){ return maxDist; }

// The tracer uses distances to identify the surface and find its normal.
float sdfOf(int id, vec3 p){
    if(id == MATTE) return length(p - matteCenter) - 1.;
    if(id == METAL) return length(p - metalCenter) - 1.;
    if(id == GLASS) return length(p - glassCenter) - 1.;
    return p.y;  // floor
}

void sdfAll(vec3 p){
    gSDF[MATTE] = sdfOf(MATTE, p);
    gSDF[METAL] = sdfOf(METAL, p);
    gSDF[GLASS] = sdfOf(GLASS, p);
    gSDF[FLOOR] = sdfOf(FLOOR, p);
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
    if(id == FLOOR){
        m.surface.diffuse = vec3(0.55, 0.52, 0.47);
    }
    return m;
}

// No sphere lights to aim at.
int numLights(){ return 0; }

void lightSphere(int i, out vec3 center, out float radius){
    center = vec3(0.);
    radius = 0.;
}
