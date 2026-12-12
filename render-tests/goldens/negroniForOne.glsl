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

//--- library: glsl/shapes/models/bottle.glsl ---
//----------------------------------------------------------------------------
// bottle: a rounded cylinder for the base and one for the neck, joined
// smoothly, hollowed to a glass wall, with the neck cut open. `bump` adds a
// dimple under the base.
//
// bottleDistance is the glass. bottleCavity is the inside, for a liquid.
//----------------------------------------------------------------------------


//the solid before it is hollowed. The glass and the cavity both come from it.
float bottle_solid(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                   float neckHeight, float rounded, float smoothJoin, float bump){
    float base = cylinderDistance(p, baseRadius, baseHeight, rounded);
    vec3  q    = p - vec3(0.0, baseHeight + neckHeight, 0.0);
    float neck = cylinderDistance(q, neckRadius, neckHeight, rounded);
    float solid = opSmoothUnion(base, neck, smoothJoin);
    if(bump != 0.0){
        float dimple = length(p + vec3(0.0, baseHeight, 0.0)) - 0.25;
        solid = opSmoothIntersect(solid, -dimple, 1.0);             //the dimple
    }
    return solid;
}


// p is in the bottle's own coordinates, with the origin at the centre of the
// base. The glass: the solid hollowed to a wall of `thickness`.
float bottleDistance(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                     float neckHeight, float thickness, float rounded, float smoothJoin, float bump){
    float solid = bottle_solid(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump);
    float shell = opOnion(solid, thickness);
    float top   = (p.y - (baseHeight + neckHeight)) - neckHeight/3.0;   //cut the neck open
    return opSmoothIntersect(shell, top, thickness);
}


// the cavity: the solid moved in by the wall
float bottleCavity(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                   float neckHeight, float thickness, float rounded, float smoothJoin, float bump){
    return bottle_solid(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump) + thickness;
}


// a bounding cylinder, centred on the shape and not on the origin
float bottleBound(vec3 p, float baseRadius, float baseHeight, float neckHeight,
                  float thickness, float rounded, float smoothJoin){
    float yTop = baseHeight + (4.0/3.0)*neckHeight + thickness + 0.1;
    float yBot = -(baseHeight + rounded + thickness + 0.1);
    float R    = baseRadius + thickness + 0.25*smoothJoin + 0.1;
    return cylinderSlab(p - vec3(0.0, 0.5*(yTop + yBot), 0.0), R, 0.5*(yTop - yBot));
}


// the bottle with a liquid in it, filled to `fill` of the base's height. Two
// regions from one call: the liquid is the cavity, cut off at the waterline.
void filledBottleDistance(vec3 p, float baseRadius, float baseHeight, float neckRadius, float neckHeight,
                          float thickness, float rounded, float smoothJoin, float bump, float fill,
                          out float glass, out float liquid){
    glass  = bottleDistance(p, baseRadius, baseHeight, neckRadius, neckHeight, thickness, rounded, smoothJoin, bump);
    liquid = max(bottleCavity(p, baseRadius, baseHeight, neckRadius, neckHeight, thickness, rounded, smoothJoin, bump),
                 p.y - baseHeight*fill);
}

float filledBottleBound(vec3 p, float baseRadius, float baseHeight, float neckHeight,
                        float thickness, float rounded, float smoothJoin){
    return bottleBound(p, baseRadius, baseHeight, neckHeight, thickness, rounded, smoothJoin);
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

const int ID_NEGRONI_GLASS = 0;
const int ID_NEGRONI_LIQUID = 1;
const int ID_GIN_GLASS = 2;
const int ID_GIN_LIQUID = 3;
const int ID_CAMPARI_GLASS = 4;
const int ID_CAMPARI_LIQUID = 5;
const int ID_VERMOUTH_GLASS = 6;
const int ID_VERMOUTH_LIQUID = 7;
const int ID_LIGHT = 8;
const int ID_ROOM = 9;

const int N_OBJ = 10;
float gSDF[N_OBJ];

//--- negroni -----------------------------------------------------------

const vec3 NEGRONI_P = vec3(-1.0, -0.15, -1.2);

void sdf_negroni(vec3 p, out float negroni_glass, out float negroni_liquid){
    vec3 q = p - NEGRONI_P;
    filledCocktailGlassDistance(q, 1.0, 1.0, 0.1, 0.3, 0.33333333, negroni_glass, negroni_liquid);
}

float sdf_negroni_glass(vec3 p){
    float negroni_glass, negroni_liquid;
    sdf_negroni(p, negroni_glass, negroni_liquid);
    return negroni_glass;
}

float sdf_negroni_liquid(vec3 p){
    float negroni_glass, negroni_liquid;
    sdf_negroni(p, negroni_glass, negroni_liquid);
    return negroni_liquid;
}

float bound_negroni(vec3 p){
    vec3 q = p - NEGRONI_P;
    return filledCocktailGlassBound(q, 1.0, 1.0, 0.3);
}

Material material_negroni_glass(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = 0.1*vec3(0.3, 0.05, 0.2);
    return m;
}

Material material_negroni_liquid(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.2;
    m.medium.absorb    = 3.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0 + 0.25*vec3(0.2, 1.0, 0.6));
    return m;
}

//--- gin ---------------------------------------------------------------

const vec3 GIN_P = vec3(2.0, 0.48, 1.0);

void sdf_gin(vec3 p, out float gin_glass, out float gin_liquid){
    vec3 q = p - GIN_P;
    filledBottleDistance(q, 1.25, 1.5, 0.3, 1.0, 0.1, 0.1, 0.3, 1.0, 0.6, gin_glass, gin_liquid);
}

float sdf_gin_glass(vec3 p){
    float gin_glass, gin_liquid;
    sdf_gin(p, gin_glass, gin_liquid);
    return gin_glass;
}

float sdf_gin_liquid(vec3 p){
    float gin_glass, gin_liquid;
    sdf_gin(p, gin_glass, gin_liquid);
    return gin_liquid;
}

float bound_gin(vec3 p){
    vec3 q = p - GIN_P;
    return filledBottleBound(q, 1.25, 1.5, 1.0, 0.1, 0.1, 0.3);
}

Material material_gin_glass(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = 0.5*vec3(0.3, 0.05, 0.08);
    return m;
}

Material material_gin_liquid(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.3;
    m.medium.absorb    = vec3(0.1, 0.05, 0.0);
    return m;
}

//--- campari -----------------------------------------------------------

const vec3 CAMPARI_P = vec3(3.0, 2.4, -6.0);

void sdf_campari(vec3 p, out float campari_glass, out float campari_liquid){
    vec3 q = p - CAMPARI_P;
    filledBottleDistance(q, 1.0, 3.5, 0.3, 0.75, 0.02, 0.1, 0.5, 0.0, 0.5, campari_glass, campari_liquid);
}

float sdf_campari_glass(vec3 p){
    float campari_glass, campari_liquid;
    sdf_campari(p, campari_glass, campari_liquid);
    return campari_glass;
}

float sdf_campari_liquid(vec3 p){
    float campari_glass, campari_liquid;
    sdf_campari(p, campari_glass, campari_liquid);
    return campari_liquid;
}

float bound_campari(vec3 p){
    vec3 q = p - CAMPARI_P;
    return filledBottleBound(q, 1.0, 3.5, 0.75, 0.02, 0.1, 0.5);
}

Material material_campari_glass(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = 0.1*vec3(0.3, 0.05, 0.05);
    return m;
}

Material material_campari_liquid(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.3;
    m.medium.absorb    = 2.5*vec3(0.2, 1.0, 0.6);
    return m;
}

//--- vermouth ----------------------------------------------------------

const vec3 VERMOUTH_P = vec3(5.0, 1.32, -3.0);

void sdf_vermouth(vec3 p, out float vermouth_glass, out float vermouth_liquid){
    vec3 q = p - VERMOUTH_P;
    filledBottleDistance(q, 0.75, 2.5, 0.3, 2.25, 0.05, 0.1, 1.5, 1.0, 0.6, vermouth_glass, vermouth_liquid);
}

float sdf_vermouth_glass(vec3 p){
    float vermouth_glass, vermouth_liquid;
    sdf_vermouth(p, vermouth_glass, vermouth_liquid);
    return vermouth_glass;
}

float sdf_vermouth_liquid(vec3 p){
    float vermouth_glass, vermouth_liquid;
    sdf_vermouth(p, vermouth_glass, vermouth_liquid);
    return vermouth_liquid;
}

float bound_vermouth(vec3 p){
    vec3 q = p - VERMOUTH_P;
    return filledBottleBound(q, 0.75, 2.5, 2.25, 0.05, 0.1, 1.5);
}

Material material_vermouth_glass(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = 0.5*vec3(0.3, 0.05, 0.08);
    return m;
}

Material material_vermouth_liquid(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.3;
    m.medium.absorb    = 5.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0);
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-7.0, 3.0, 2.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 0.75);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 0.75);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 200.0*vec3(1.0);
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
    sdf_negroni(p, gSDF[ID_NEGRONI_GLASS], gSDF[ID_NEGRONI_LIQUID]);
    sdf_gin(p, gSDF[ID_GIN_GLASS], gSDF[ID_GIN_LIQUID]);
    sdf_campari(p, gSDF[ID_CAMPARI_GLASS], gSDF[ID_CAMPARI_LIQUID]);
    sdf_vermouth(p, gSDF[ID_VERMOUTH_GLASS], gSDF[ID_VERMOUTH_LIQUID]);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_NEGRONI_GLASS) return sdf_negroni_glass(p);
    if(id == ID_NEGRONI_LIQUID) return sdf_negroni_liquid(p);
    if(id == ID_GIN_GLASS) return sdf_gin_glass(p);
    if(id == ID_GIN_LIQUID) return sdf_gin_liquid(p);
    if(id == ID_CAMPARI_GLASS) return sdf_campari_glass(p);
    if(id == ID_CAMPARI_LIQUID) return sdf_campari_liquid(p);
    if(id == ID_VERMOUTH_GLASS) return sdf_vermouth_glass(p);
    if(id == ID_VERMOUTH_LIQUID) return sdf_vermouth_liquid(p);
    if(id == ID_LIGHT) return sdf_light(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_NEGRONI_GLASS) return material_negroni_glass(p, n);
    if(id == ID_NEGRONI_LIQUID) return material_negroni_liquid(p, n);
    if(id == ID_GIN_GLASS) return material_gin_glass(p, n);
    if(id == ID_GIN_LIQUID) return material_gin_liquid(p, n);
    if(id == ID_CAMPARI_GLASS) return material_campari_glass(p, n);
    if(id == ID_CAMPARI_LIQUID) return material_campari_liquid(p, n);
    if(id == ID_VERMOUTH_GLASS) return material_vermouth_glass(p, n);
    if(id == ID_VERMOUTH_LIQUID) return material_vermouth_liquid(p, n);
    if(id == ID_LIGHT) return material_light(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_negroni = bound_negroni(p);
    if(b_negroni > BOUND_MARGIN){ d = min(d, b_negroni); }
    else{
        float negroni_glass, negroni_liquid;
        sdf_negroni(p, negroni_glass, negroni_liquid);
        d = min(d, min(negroni_glass, negroni_liquid));
    }
    float b_gin = bound_gin(p);
    if(b_gin > BOUND_MARGIN){ d = min(d, b_gin); }
    else{
        float gin_glass, gin_liquid;
        sdf_gin(p, gin_glass, gin_liquid);
        d = min(d, min(gin_glass, gin_liquid));
    }
    float b_campari = bound_campari(p);
    if(b_campari > BOUND_MARGIN){ d = min(d, b_campari); }
    else{
        float campari_glass, campari_liquid;
        sdf_campari(p, campari_glass, campari_liquid);
        d = min(d, min(campari_glass, campari_liquid));
    }
    float b_vermouth = bound_vermouth(p);
    if(b_vermouth > BOUND_MARGIN){ d = min(d, b_vermouth); }
    else{
        float vermouth_glass, vermouth_liquid;
        sdf_vermouth(p, vermouth_glass, vermouth_liquid);
        d = min(d, min(vermouth_glass, vermouth_liquid));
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
    c = LIGHT_P; r = 0.75;
}
