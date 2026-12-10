//--- library: glsl/shapes/models/cocktailGlass.glsl ---
//----------------------------------------------------------------------------
// cocktailGlass
//----------------------------------------------------------------------------


// The wall of the bowl, with the cavity removed and the underside scooped out
// by a ball. `cavity` returns the distance to the enclosed volume, so the
// liquid can be built from the same evaluation.
//
// p is in the glass's own coordinates, with the origin at the centre of the bowl.
//@shape cocktailGlass -> wall, cavity
float cocktailGlassDistance(vec3 p, float radius, float height,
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


// a bounding cylinder about the y axis, over the bowl and the ball below it
float cocktailGlassBound(vec3 p, float radius, float height, float base){
    return cylinderSlab(p, radius + 0.3, height + 2.*base + 1.);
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


// the cavity: the solid moved in by the wall. For a liquid in a group:
// `drink = max(bottleCavity(q, ...), q.y - level)`.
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
float roomTrace(Vector tv, vec3 centre, vec3 halfSize){
    vec3  o  = tv.pos - centre;
    vec3  t0 = (-halfSize - o)/tv.dir;
    vec3  t1 = ( halfSize - o)/tv.dir;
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


//--- the objects, inner to outer
const int ID_NEGRONIGLASS = 0;
const int ID_NEGRONI = 1;
const int ID_GINGLASS = 2;
const int ID_GIN = 3;
const int ID_CAMPARIGLASS = 4;
const int ID_CAMPARI = 5;
const int ID_VERMOUTHGLASS = 6;
const int ID_VERMOUTH = 7;
const int ID_LIGHT = 8;
const int ID_ROOM = 9;

const int N_OBJ = 10;
float gSDF[N_OBJ];


//--- negroni -----------------------------------------------------------

const vec3 NEGRONI_P = vec3(-1.0, -0.15, -1.2);

const float N_RADIUS    = 1.0;
const float N_HEIGHT    = 1.0;
const float N_THICKNESS = 0.1;
const float N_BASE      = 0.3;
const float N_LEVEL     = N_HEIGHT/3.0;

void sdf_negroni(vec3 p, out float negroniGlass, out float negroni){
    vec3 q = p - NEGRONI_P;
    float cavity;
    negroniGlass = cocktailGlassDistance(q, N_RADIUS, N_HEIGHT, N_THICKNESS, N_BASE, cavity);
    negroni      = max(cavity, q.y - N_LEVEL);
}

float sdf_negroniGlass(vec3 p){ float negroniGlass, negroni; sdf_negroni(p, negroniGlass, negroni); return negroniGlass; }
float sdf_negroni(vec3 p){ float negroniGlass, negroni; sdf_negroni(p, negroniGlass, negroni); return negroni; }

float bound_negroni(vec3 p){
    vec3 q = p - NEGRONI_P;
    return cocktailGlassBound(q, N_RADIUS, N_HEIGHT, N_BASE);
}

Material material_negroniGlass(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.5;
    m.interior.absorb = 0.1*vec3(0.3, 0.05, 0.2);
    return m;
}

Material material_negroni(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.2;
    m.interior.absorb = 3.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0 + 0.25*vec3(0.2, 1.0, 0.6));
    return m;
}


//--- ginBottle ---------------------------------------------------------

const vec3 GINBOTTLE_P = vec3(2.0, 0.48, 1.0);

const float G_BASE_R = 1.25;
const float G_BASE_H = 1.5;
const float G_NECK_R = 0.3;
const float G_NECK_H = 1.0;
const float G_THICK  = 0.1;
const float G_ROUND  = 0.1;
const float G_JOIN   = 0.3;
const float G_BUMP   = 1.0;
const float G_FILL   = 0.6;

void sdf_ginBottle(vec3 p, out float ginGlass, out float gin){
    vec3 q = p - GINBOTTLE_P;
    ginGlass = bottleDistance(q, G_BASE_R, G_BASE_H, G_NECK_R, G_NECK_H, G_THICK, G_ROUND, G_JOIN, G_BUMP);
    gin      = max(bottleCavity(q, G_BASE_R, G_BASE_H, G_NECK_R, G_NECK_H, G_THICK, G_ROUND, G_JOIN, G_BUMP),
                   q.y - G_BASE_H*G_FILL);
}

float sdf_ginGlass(vec3 p){ float ginGlass, gin; sdf_ginBottle(p, ginGlass, gin); return ginGlass; }
float sdf_gin(vec3 p){ float ginGlass, gin; sdf_ginBottle(p, ginGlass, gin); return gin; }

float bound_ginBottle(vec3 p){
    vec3 q = p - GINBOTTLE_P;
    return bottleBound(q, G_BASE_R, G_BASE_H, G_NECK_H, G_THICK, G_ROUND, G_JOIN);
}

Material material_ginGlass(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.5;
    m.interior.absorb = 0.5*vec3(0.3, 0.05, 0.08);
    return m;
}

Material material_gin(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.3;
    m.interior.absorb = vec3(0.1, 0.05, 0.0);
    return m;
}


//--- campariBottle -----------------------------------------------------

const vec3 CAMPARIBOTTLE_P = vec3(3.0, 2.4, -6.0);

const float C_BASE_R = 1.0;
const float C_BASE_H = 3.5;
const float C_NECK_R = 0.3;
const float C_NECK_H = 0.75;
const float C_THICK  = 0.02;
const float C_ROUND  = 0.1;
const float C_JOIN   = 0.5;
const float C_BUMP   = 0.0;
const float C_FILL   = 0.5;

void sdf_campariBottle(vec3 p, out float campariGlass, out float campari){
    vec3 q = p - CAMPARIBOTTLE_P;
    campariGlass = bottleDistance(q, C_BASE_R, C_BASE_H, C_NECK_R, C_NECK_H, C_THICK, C_ROUND, C_JOIN, C_BUMP);
    campari      = max(bottleCavity(q, C_BASE_R, C_BASE_H, C_NECK_R, C_NECK_H, C_THICK, C_ROUND, C_JOIN, C_BUMP),
                       q.y - C_BASE_H*C_FILL);
}

float sdf_campariGlass(vec3 p){ float campariGlass, campari; sdf_campariBottle(p, campariGlass, campari); return campariGlass; }
float sdf_campari(vec3 p){ float campariGlass, campari; sdf_campariBottle(p, campariGlass, campari); return campari; }

float bound_campariBottle(vec3 p){
    vec3 q = p - CAMPARIBOTTLE_P;
    return bottleBound(q, C_BASE_R, C_BASE_H, C_NECK_H, C_THICK, C_ROUND, C_JOIN);
}

Material material_campariGlass(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.5;
    m.interior.absorb = 0.1*vec3(0.3, 0.05, 0.05);
    return m;
}

Material material_campari(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.3;
    m.interior.absorb = 2.5*vec3(0.2, 1.0, 0.6);
    return m;
}


//--- vermouthBottle ----------------------------------------------------

const vec3 VERMOUTHBOTTLE_P = vec3(5.0, 1.32, -3.0);

const float V_BASE_R = 0.75;
const float V_BASE_H = 2.5;
const float V_NECK_R = 0.3;
const float V_NECK_H = 2.25;
const float V_THICK  = 0.05;
const float V_ROUND  = 0.1;
const float V_JOIN   = 1.5;
const float V_BUMP   = 1.0;
const float V_FILL   = 0.6;

void sdf_vermouthBottle(vec3 p, out float vermouthGlass, out float vermouth){
    vec3 q = p - VERMOUTHBOTTLE_P;
    vermouthGlass = bottleDistance(q, V_BASE_R, V_BASE_H, V_NECK_R, V_NECK_H, V_THICK, V_ROUND, V_JOIN, V_BUMP);
    vermouth      = max(bottleCavity(q, V_BASE_R, V_BASE_H, V_NECK_R, V_NECK_H, V_THICK, V_ROUND, V_JOIN, V_BUMP),
                        q.y - V_BASE_H*V_FILL);
}

float sdf_vermouthGlass(vec3 p){ float vermouthGlass, vermouth; sdf_vermouthBottle(p, vermouthGlass, vermouth); return vermouthGlass; }
float sdf_vermouth(vec3 p){ float vermouthGlass, vermouth; sdf_vermouthBottle(p, vermouthGlass, vermouth); return vermouth; }

float bound_vermouthBottle(vec3 p){
    vec3 q = p - VERMOUTHBOTTLE_P;
    return bottleBound(q, V_BASE_R, V_BASE_H, V_NECK_H, V_THICK, V_ROUND, V_JOIN);
}

Material material_vermouthGlass(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.5;
    m.interior.absorb = 0.5*vec3(0.3, 0.05, 0.08);
    return m;
}

Material material_vermouth(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //glass
    m.surf.transmit = 1.0;
    m.interior.ior = 1.3;
    m.interior.absorb = 5.0*(vec3(1.0) - vec3(204.0, 142.0, 105.0)/255.0);
    return m;
}


//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-7.0, 3.0, 2.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return sphereDistance(q, 0.75);
}

float trace_light(Vector tv){
    return sphereTrace(tv, LIGHT_P, 0.75);
}

Material material_light(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //light
    m.surf.emit = 200.0*vec3(1.0);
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

float trace_room(Vector tv){
    return roomTrace(tv, ROOM_P, vec3(14.25, 7.5, 15.0));
}

Material material_room(vec3 p, inout Vector n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.25, 7.5, 15.0));
    if(faceData == ROOM_CEILING){
        Material m = defaultMaterial();      //light
        m.surf.emit = roomLight*vec3(1.0);
        return m;
    }
    if(faceData == ROOM_FLOOR){
        Material m = defaultMaterial();      //matte
        m.surf.diffuse = floorColor;
        return m;
    }
    if(faceData == ROOM_LEFT){
        Material m = defaultMaterial();      //matte
        m.surf.diffuse = warmColor;
        return m;
    }
    if(faceData == ROOM_RIGHT){
        Material m = defaultMaterial();      //matte
        m.surf.diffuse = coolColor;
        return m;
    }
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = wallColor;
    return m;
}


//--- the lists ---------------------------------------------------------

void sdfAll(vec3 p){
    sdf_negroni(p, gSDF[ID_NEGRONIGLASS], gSDF[ID_NEGRONI]);
    sdf_ginBottle(p, gSDF[ID_GINGLASS], gSDF[ID_GIN]);
    sdf_campariBottle(p, gSDF[ID_CAMPARIGLASS], gSDF[ID_CAMPARI]);
    sdf_vermouthBottle(p, gSDF[ID_VERMOUTHGLASS], gSDF[ID_VERMOUTH]);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_NEGRONIGLASS){ return sdf_negroniGlass(p); }
    if(id == ID_NEGRONI){ return sdf_negroni(p); }
    if(id == ID_GINGLASS){ return sdf_ginGlass(p); }
    if(id == ID_GIN){ return sdf_gin(p); }
    if(id == ID_CAMPARIGLASS){ return sdf_campariGlass(p); }
    if(id == ID_CAMPARI){ return sdf_campari(p); }
    if(id == ID_VERMOUTHGLASS){ return sdf_vermouthGlass(p); }
    if(id == ID_VERMOUTH){ return sdf_vermouth(p); }
    if(id == ID_LIGHT){ return sdf_light(p); }
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_NEGRONIGLASS){ return material_negroniGlass(p, n); }
    if(id == ID_NEGRONI){ return material_negroni(p, n); }
    if(id == ID_GINGLASS){ return material_ginGlass(p, n); }
    if(id == ID_GIN){ return material_gin(p, n); }
    if(id == ID_CAMPARIGLASS){ return material_campariGlass(p, n); }
    if(id == ID_CAMPARI){ return material_campari(p, n); }
    if(id == ID_VERMOUTHGLASS){ return material_vermouthGlass(p, n); }
    if(id == ID_VERMOUTH){ return material_vermouth(p, n); }
    if(id == ID_LIGHT){ return material_light(p, n); }
    return material_room(p, n);
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;
    float b_negroni = bound_negroni(p);
    if(b_negroni > BOUND_MARGIN){ d = min(d, b_negroni); }
    else{
        float negroniGlass, negroni;
        sdf_negroni(p, negroniGlass, negroni);
        d = min(d, min(negroniGlass, negroni));
    }
    float b_ginBottle = bound_ginBottle(p);
    if(b_ginBottle > BOUND_MARGIN){ d = min(d, b_ginBottle); }
    else{
        float ginGlass, gin;
        sdf_ginBottle(p, ginGlass, gin);
        d = min(d, min(ginGlass, gin));
    }
    float b_campariBottle = bound_campariBottle(p);
    if(b_campariBottle > BOUND_MARGIN){ d = min(d, b_campariBottle); }
    else{
        float campariGlass, campari;
        sdf_campariBottle(p, campariGlass, campari);
        d = min(d, min(campariGlass, campari));
    }
    float b_vermouthBottle = bound_vermouthBottle(p);
    if(b_vermouthBottle > BOUND_MARGIN){ d = min(d, b_vermouthBottle); }
    else{
        float vermouthGlass, vermouth;
        sdf_vermouthBottle(p, vermouthGlass, vermouth);
        d = min(d, min(vermouthGlass, vermouth));
    }
    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_light(tv));
    d = min(d, trace_room(tv));
    return d;
}

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LIGHT_P; r = 0.75;
}
