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
const int ID_BALL0 = 0;
const int ID_BALL1 = 1;
const int ID_BALL2 = 2;
const int ID_BALL3 = 3;
const int ID_BALL4 = 4;
const int ID_BALL5 = 5;
const int ID_BALL6 = 6;
const int ID_DEEP0 = 7;
const int ID_DEEP1 = 8;
const int ID_DEEP2 = 9;
const int ID_DEEP3 = 10;
const int ID_FLOOR = 11;
const int ID_KEY = 12;
const int ID_ROOM = 13;

const int N_OBJ = 14;
float gSDF[N_OBJ];


//--- ball0 -------------------------------------------------------------

const vec3 BALL0_P = vec3(-7.2, 0.7, -6.0);

float sdf_ball0(vec3 p){
    vec3 q = p - BALL0_P;
    return sphereDistance(q, 0.7);
}

float trace_ball0(Vector tv){
    return sphereTrace(tv, BALL0_P, 0.7);
}

Material material_ball0(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.75, 0.25, 0.2);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- ball1 -------------------------------------------------------------

const vec3 BALL1_P = vec3(-4.8, 0.7, -6.0);

float sdf_ball1(vec3 p){
    vec3 q = p - BALL1_P;
    return sphereDistance(q, 0.7);
}

float trace_ball1(Vector tv){
    return sphereTrace(tv, BALL1_P, 0.7);
}

Material material_ball1(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.8, 0.55, 0.2);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- ball2 -------------------------------------------------------------

const vec3 BALL2_P = vec3(-2.4, 0.7, -6.0);

float sdf_ball2(vec3 p){
    vec3 q = p - BALL2_P;
    return sphereDistance(q, 0.7);
}

float trace_ball2(Vector tv){
    return sphereTrace(tv, BALL2_P, 0.7);
}

Material material_ball2(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.75, 0.7, 0.25);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- ball3 -------------------------------------------------------------

const vec3 BALL3_P = vec3(0.0, 0.7, -6.0);

float sdf_ball3(vec3 p){
    vec3 q = p - BALL3_P;
    return sphereDistance(q, 0.7);
}

float trace_ball3(Vector tv){
    return sphereTrace(tv, BALL3_P, 0.7);
}

Material material_ball3(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.35, 0.65, 0.3);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- ball4 -------------------------------------------------------------

const vec3 BALL4_P = vec3(2.4, 0.7, -6.0);

float sdf_ball4(vec3 p){
    vec3 q = p - BALL4_P;
    return sphereDistance(q, 0.7);
}

float trace_ball4(Vector tv){
    return sphereTrace(tv, BALL4_P, 0.7);
}

Material material_ball4(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.25, 0.55, 0.7);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- ball5 -------------------------------------------------------------

const vec3 BALL5_P = vec3(4.8, 0.7, -6.0);

float sdf_ball5(vec3 p){
    vec3 q = p - BALL5_P;
    return sphereDistance(q, 0.7);
}

float trace_ball5(Vector tv){
    return sphereTrace(tv, BALL5_P, 0.7);
}

Material material_ball5(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.35, 0.35, 0.75);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- ball6 -------------------------------------------------------------

const vec3 BALL6_P = vec3(7.2, 0.7, -6.0);

float sdf_ball6(vec3 p){
    vec3 q = p - BALL6_P;
    return sphereDistance(q, 0.7);
}

float trace_ball6(Vector tv){
    return sphereTrace(tv, BALL6_P, 0.7);
}

Material material_ball6(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.6, 0.3, 0.65);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- deep0 -------------------------------------------------------------

const vec3 DEEP0_P = vec3(-1.2, 0.5, 3.0);

float sdf_deep0(vec3 p){
    vec3 q = p - DEEP0_P;
    return sphereDistance(q, 0.5);
}

float trace_deep0(Vector tv){
    return sphereTrace(tv, DEEP0_P, 0.5);
}

Material material_deep0(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.85, 0.85, 0.82);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- deep1 -------------------------------------------------------------

const vec3 DEEP1_P = vec3(1.2, 0.5, -1.5);

float sdf_deep1(vec3 p){
    vec3 q = p - DEEP1_P;
    return sphereDistance(q, 0.5);
}

float trace_deep1(Vector tv){
    return sphereTrace(tv, DEEP1_P, 0.5);
}

Material material_deep1(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.85, 0.85, 0.82);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- deep2 -------------------------------------------------------------

const vec3 DEEP2_P = vec3(-1.2, 0.5, -11.0);

float sdf_deep2(vec3 p){
    vec3 q = p - DEEP2_P;
    return sphereDistance(q, 0.5);
}

float trace_deep2(Vector tv){
    return sphereTrace(tv, DEEP2_P, 0.5);
}

Material material_deep2(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.85, 0.85, 0.82);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- deep3 -------------------------------------------------------------

const vec3 DEEP3_P = vec3(1.2, 0.5, -16.0);

float sdf_deep3(vec3 p){
    vec3 q = p - DEEP3_P;
    return sphereDistance(q, 0.5);
}

float trace_deep3(Vector tv){
    return sphereTrace(tv, DEEP3_P, 0.5);
}

Material material_deep3(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.85, 0.85, 0.82);
    m.surf.roughness = 0.2;
    m.surf.gloss = 0.04;
    return m;
}


//--- floor -------------------------------------------------------------

const vec3 FLOOR_P = vec3(0.0, -0.049, -6.0);

float sdf_floor(vec3 p){
    vec3 q = p - FLOOR_P;
    return boxDistance(q, vec3(16.0, 0.05, 22.0));
}

float trace_floor(Vector tv){
    return boxTrace(tv, FLOOR_P, vec3(16.0, 0.05, 22.0));
}

Material material_floor(vec3 p, inout Vector n){
    vec3 q = p - FLOOR_P;
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = mod(floor(q.x) + floor(q.z), 2.0) < 1.0 ? vec3(0.7) : vec3(0.1);
    return m;
}


//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(-6.0, 10.0, 4.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return sphereDistance(q, 1.5);
}

float trace_key(Vector tv){
    return sphereTrace(tv, KEY_P, 1.5);
}

Material material_key(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //light
    m.surf.emit = 160.0*vec3(0.9);
    return m;
}


//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 8.0, -6.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(16.0, 8.0, 22.0));
}

float trace_room(Vector tv){
    return roomTrace(tv, ROOM_P, vec3(16.0, 8.0, 22.0));
}

Material material_room(vec3 p, inout Vector n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(16.0, 8.0, 22.0));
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
    gSDF[ID_BALL0] = sdf_ball0(p);
    gSDF[ID_BALL1] = sdf_ball1(p);
    gSDF[ID_BALL2] = sdf_ball2(p);
    gSDF[ID_BALL3] = sdf_ball3(p);
    gSDF[ID_BALL4] = sdf_ball4(p);
    gSDF[ID_BALL5] = sdf_ball5(p);
    gSDF[ID_BALL6] = sdf_ball6(p);
    gSDF[ID_DEEP0] = sdf_deep0(p);
    gSDF[ID_DEEP1] = sdf_deep1(p);
    gSDF[ID_DEEP2] = sdf_deep2(p);
    gSDF[ID_DEEP3] = sdf_deep3(p);
    gSDF[ID_FLOOR] = sdf_floor(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_BALL0){ return sdf_ball0(p); }
    if(id == ID_BALL1){ return sdf_ball1(p); }
    if(id == ID_BALL2){ return sdf_ball2(p); }
    if(id == ID_BALL3){ return sdf_ball3(p); }
    if(id == ID_BALL4){ return sdf_ball4(p); }
    if(id == ID_BALL5){ return sdf_ball5(p); }
    if(id == ID_BALL6){ return sdf_ball6(p); }
    if(id == ID_DEEP0){ return sdf_deep0(p); }
    if(id == ID_DEEP1){ return sdf_deep1(p); }
    if(id == ID_DEEP2){ return sdf_deep2(p); }
    if(id == ID_DEEP3){ return sdf_deep3(p); }
    if(id == ID_FLOOR){ return sdf_floor(p); }
    if(id == ID_KEY){ return sdf_key(p); }
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_BALL0){ return material_ball0(p, n); }
    if(id == ID_BALL1){ return material_ball1(p, n); }
    if(id == ID_BALL2){ return material_ball2(p, n); }
    if(id == ID_BALL3){ return material_ball3(p, n); }
    if(id == ID_BALL4){ return material_ball4(p, n); }
    if(id == ID_BALL5){ return material_ball5(p, n); }
    if(id == ID_BALL6){ return material_ball6(p, n); }
    if(id == ID_DEEP0){ return material_deep0(p, n); }
    if(id == ID_DEEP1){ return material_deep1(p, n); }
    if(id == ID_DEEP2){ return material_deep2(p, n); }
    if(id == ID_DEEP3){ return material_deep3(p, n); }
    if(id == ID_FLOOR){ return material_floor(p, n); }
    if(id == ID_KEY){ return material_key(p, n); }
    return material_room(p, n);
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;

    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_ball0(tv));
    d = min(d, trace_ball1(tv));
    d = min(d, trace_ball2(tv));
    d = min(d, trace_ball3(tv));
    d = min(d, trace_ball4(tv));
    d = min(d, trace_ball5(tv));
    d = min(d, trace_ball6(tv));
    d = min(d, trace_deep0(tv));
    d = min(d, trace_deep1(tv));
    d = min(d, trace_deep2(tv));
    d = min(d, trace_deep3(tv));
    d = min(d, trace_floor(tv));
    d = min(d, trace_key(tv));
    d = min(d, trace_room(tv));
    return d;
}

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = KEY_P; r = 1.5;
}
