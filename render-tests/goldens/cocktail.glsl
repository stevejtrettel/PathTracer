//--- library: glsl/shapes/models/cocktailGlass.glsl ---
//----------------------------------------------------------------------------
// cocktailGlass
//----------------------------------------------------------------------------


// The wall of the bowl, with the cavity removed and the underside scooped out
// by a ball. `cavity` returns the distance to the enclosed volume, so the
// liquid can be built from the same evaluation.
//
// p is in the glass's own coordinates, with the origin at the centre of the bowl.
float cocktailGlass_wall(vec3 p, float radius, float height,
                         float thickness, float base, out float cavity){

    float outside = cylinderDistance(p, radius, height, 0.1);

    vec3  q      = p - vec3(0., 2.*base, 0.);
    float inside = cylinderDistance(q, radius - thickness, height, 0.05);

    float dist = max(outside, -inside);

    q = p + vec3(0., height - 1.75*base/2.5, 0.);
    float ball = length(q) - 2.*base/2.5;

    cavity = inside;
    return smax(dist, -ball, 0.2);
}


// the glass alone
float cocktailGlassDistance(vec3 p, float radius, float height, float thickness, float base){
    float cavity;
    return cocktailGlass_wall(p, radius, height, thickness, base, cavity);
}


// the glass with a drink in it, up to the height `level`. Two regions from
// one evaluation: the liquid is the cavity, cut off at the waterline.
void filledCocktailGlassDistance(vec3 p, float radius, float height, float thickness, float base, float level,
                                 out float glass, out float liquid){
    float cavity;
    glass  = cocktailGlass_wall(p, radius, height, thickness, base, cavity);
    liquid = max(cavity, p.y - level);
}


// a bounding cylinder about the y axis, over the bowl and the ball below it
float cocktailGlassBound(vec3 p, float radius, float height, float base){
    return cylinderSlab(p, radius + 0.3, height + 2.*base + 1.);
}

float filledCocktailGlassBound(vec3 p, float radius, float height, float base){
    return cocktailGlassBound(p, radius, height, base);
}

//--- library: glsl/shapes/environments/room.glsl ---
//----------------------------------------------------------------------------
// room: a closed box, seen from the inside.
//
// The room is one region whose solid is everything outside the box, so the
// inside is open air. Its six walls are not six objects: the material asks
// which wall a point is on (roomFaceData).
//----------------------------------------------------------------------------


const int ROOM_FLOOR   = 0;
const int ROOM_CEILING = 1;
const int ROOM_LEFT    = 2;
const int ROOM_RIGHT   = 3;
const int ROOM_FRONT   = 4;
const int ROOM_BACK    = 5;


// p is in the room's own coordinates, with the origin at the centre. Negative
// in the walls and positive in the open inside: a box turned inside out.
float roomDistance(vec3 p, vec3 halfSize){
    return -boxDistance(p, halfSize);
}


// Exact ray intersection, in world coordinates. From inside the box it is the
// distance at which the ray leaves: the nearest of the three far crossings.
// The camera may also be outside, behind the see-through fourth wall. Then the
// far crossing is a wall only if the ray passes through the box; a ray that
// misses the box sees the sky.
float roomTrace(Ray ray, vec3 centre, vec3 halfSize){
    vec3  o  = ray.pos - centre;
    vec3  t0 = (-halfSize - o)/ray.dir;
    vec3  t1 = ( halfSize - o)/ray.dir;
    vec3  tm = max(t0, t1);
    vec3  tn = min(t0, t1);
    float t  = min(tm.x, min(tm.y, tm.z));
    if(t < 0. || max(tn.x, max(tn.y, tn.z)) > t){ return maxDist; }
    return min(t, maxDist);
}


// Which wall p is on, or nearest to. A material that reads `faceData` is given
// this (docs/shape-data.md). d is negative inside the room, so its largest
// component is the axis along which p is closest to a wall, and the sign of p
// says which of that axis's two walls.
int roomFaceData(vec3 p, vec3 halfSize){
    vec3 d = abs(p) - halfSize;

    if(d.y >= d.x && d.y >= d.z){
        return (p.y > 0.) ? ROOM_CEILING : ROOM_FLOOR;
    }
    if(d.x >= d.z){
        return (p.x > 0.) ? ROOM_RIGHT : ROOM_LEFT;
    }
    return (p.z > 0.) ? ROOM_BACK : ROOM_FRONT;
}

//--- Objects, inner to outer -------------------------------------------

const int ID_COCKTAIL_GLASS = 0;
const int ID_COCKTAIL_LIQUID = 1;
const int ID_LIGHT = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

//--- cocktail ----------------------------------------------------------

const vec3 COCKTAIL_P = vec3(-1.0, 0.1, -1.2);

void sdf_cocktail(vec3 p, out float cocktail_glass, out float cocktail_liquid){
    vec3 q = p - COCKTAIL_P;
    filledCocktailGlassDistance(q, 1.0, 1.0, 0.1, 0.3, 0.33333333, cocktail_glass, cocktail_liquid);
}

float sdf_cocktail_glass(vec3 p){
    float cocktail_glass, cocktail_liquid;
    sdf_cocktail(p, cocktail_glass, cocktail_liquid);
    return cocktail_glass;
}

float sdf_cocktail_liquid(vec3 p){
    float cocktail_glass, cocktail_liquid;
    sdf_cocktail(p, cocktail_glass, cocktail_liquid);
    return cocktail_liquid;
}

float bound_cocktail(vec3 p){
    vec3 q = p - COCKTAIL_P;
    return filledCocktailGlassBound(q, 1.0, 1.0, 0.3);
}

Material material_cocktail_glass(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = 0.1*vec3(0.3, 0.05, 0.2);
    return m;
}

Material material_cocktail_liquid(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.2;
    m.medium.absorb    = 3.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0 + 0.25*vec3(0.2, 1.0, 0.6));
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-7.0, 4.0, 2.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 1.5);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 1.5);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 100.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(-5.75, 6.5, -5.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.25, 7.5, 15.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.25, 7.5, 15.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.25, 7.5, 15.0));
    if(faceData == ROOM_CEILING){
        Material m = defaultMaterial();  //light
        m.surface.emit = roomLight*vec3(1.0);
        return m;
    }
    if(faceData == ROOM_FLOOR){
        Material m = defaultMaterial();  //matte
        m.surface.diffuse = floorColor;
        return m;
    }
    if(faceData == ROOM_LEFT){
        Material m = defaultMaterial();  //matte
        m.surface.diffuse = warmColor;
        return m;
    }
    if(faceData == ROOM_RIGHT){
        Material m = defaultMaterial();  //matte
        m.surface.diffuse = coolColor;
        return m;
    }
    Material m = defaultMaterial();  //matte
    m.surface.diffuse = wallColor;
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    sdf_cocktail(p, gSDF[ID_COCKTAIL_GLASS], gSDF[ID_COCKTAIL_LIQUID]);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_COCKTAIL_GLASS) return sdf_cocktail_glass(p);
    if(id == ID_COCKTAIL_LIQUID) return sdf_cocktail_liquid(p);
    if(id == ID_LIGHT) return sdf_light(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_COCKTAIL_GLASS) return material_cocktail_glass(p, n);
    if(id == ID_COCKTAIL_LIQUID) return material_cocktail_liquid(p, n);
    if(id == ID_LIGHT) return material_light(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_cocktail = bound_cocktail(p);
    if(b_cocktail > BOUND_MARGIN){ d = min(d, b_cocktail); }
    else{
        float cocktail_glass, cocktail_liquid;
        sdf_cocktail(p, cocktail_glass, cocktail_liquid);
        d = min(d, min(cocktail_glass, cocktail_liquid));
    }
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_light(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LIGHT_P; r = 1.5;
}
