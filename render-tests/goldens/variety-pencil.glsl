//--- library: glsl/shapes/variety.glsl ---
//@noshape
//----------------------------------------------------------------------------
// Algebraic varieties
//
// A variety is written as an equation, in plain float GLSL (the formulas are
// in glsl/shapes/varieties/). The rest is derived:
//
//   1. the gradient    the generator writes code that computes the value and
//                      the gradient together, for each equation a scene uses
//   2. the distance    DE(value, |gradient|), a first-order estimate of the
//                      distance to the zero set (math/dualNumbers.glsl)
//   3. the extent      the zero set is unbounded, so it is clipped to a shape
//   4. the thickness   a level set is infinitely thin. Left alone it is a
//                      sheet; thickened, it has an inside.
//
// This file holds 2 and 4.
//----------------------------------------------------------------------------


// data.xyz is the gradient and data.w the value, both at the scaled point.
// `scale` is the variety's zoom. By the chain rule it multiplies the gradient,
// which keeps the distance in the object's own units.
float varietyDistance(vec4 data, float scale){
    return DE(data.w, length(data.xyz)*scale);
}


// Thicken a level set into a shell with an inside: solid where
// -inner < dist < outer, so the thickness is inner + outer. Keep that well
// above 2*AT_THRESH, or the two faces cannot be told apart.
float varietyShell(float dist, float inner, float outer){
    return abs(dist - 0.5*(outer - inner)) - 0.5*(inner + outer);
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
const int ID_HESSE = 0;
const int ID_CHMUTOV = 1;
const int ID_LAMP = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];


//--- hesse -------------------------------------------------------------

const vec3 HESSE_P = vec3(-2.2, 1.9, -1.0);

vec4 data_hesse(vec3 p){
    vec4 x = vec4(p.x, 1.0, 0.0, 0.0);
    vec4 y = vec4(p.y, 0.0, 1.0, 0.0);
    vec4 z = vec4(p.z, 0.0, 0.0, 1.0);
    vec4 x2 = tsqr(x);
    vec4 x3 = tmul(x2, x);
    vec4 y2 = tsqr(y);
    vec4 y3 = tmul(y2, y);
    vec4 z2 = tsqr(z);
    vec4 z3 = tmul(z2, z);
    vec4 v = x3 + y3 + z3 - 3.0*a*tmul(x, y, z);
    return v.yzwx;
}

float sdf_hesse(vec3 p){
    vec3 q = p - HESSE_P;
    float d = varietyDistance(data_hesse(q), 1.0);
    return max(d, sphereDistance(q, 1.8));
}

float bound_hesse(vec3 p){
    vec3 q = p - HESSE_P;
    return sphereDistance(q, 1.8);
}

Material material_hesse(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.75, 0.33, 0.24);
    m.surf.roughness = 0.3;
    m.surf.gloss = 0.06;
    return m;
}


//--- chmutov -----------------------------------------------------------

const vec3 CHMUTOV_P = vec3(2.2, 1.9, -1.0);

vec4 cheb(vec4 x, int n){
    for(int i = 0; i < n; i++){
        x = 2.0*tmul(x, x) - vec4(1.0, 0.0, 0.0, 0.0);
    }
    return x;
}

vec4 chmutov(vec4 x, vec4 y, vec4 z){
    int n = 2;
    return cheb(x, n) + cheb(y, n) + cheb(z, n) + vec4(1.0, 0.0, 0.0, 0.0);
}

vec4 data_chmutov(vec3 p){
    vec4 x = vec4(p.x, 1.0, 0.0, 0.0);
    vec4 y = vec4(p.y, 0.0, 1.0, 0.0);
    vec4 z = vec4(p.z, 0.0, 0.0, 1.0);
    vec4 v = chmutov(x, y, z);
    return v.yzwx;
}

float sdf_chmutov(vec3 p){
    vec3 q = p - CHMUTOV_P;
    float d = varietyDistance(data_chmutov(q), 1.0);
    return smax(d, sphereDistance(q, 1.8), 0.06);
}

float bound_chmutov(vec3 p){
    vec3 q = p - CHMUTOV_P;
    float d = sphereDistance(q, 1.8);
    return d - 0.06;
}

Material material_chmutov(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.3, 0.42, 0.58);
    m.surf.roughness = 0.3;
    m.surf.gloss = 0.06;
    return m;
}


//--- lamp --------------------------------------------------------------

const vec3 LAMP_P = vec3(-4.0, 8.5, 5.0);

float sdf_lamp(vec3 p){
    vec3 q = p - LAMP_P;
    return sphereDistance(q, 1.4);
}

float trace_lamp(Vector tv){
    return sphereTrace(tv, LAMP_P, 1.4);
}

Material material_lamp(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //light
    m.surf.emit = lampPower*vec3(1.0, 0.95, 0.88);
    return m;
}


//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 6.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(10.0, 6.0, 10.0));
}

float trace_room(Vector tv){
    return roomTrace(tv, ROOM_P, vec3(10.0, 6.0, 10.0));
}

Material material_room(vec3 p, inout Vector n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(10.0, 6.0, 10.0));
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
    gSDF[ID_HESSE] = sdf_hesse(p);
    gSDF[ID_CHMUTOV] = sdf_chmutov(p);
    gSDF[ID_LAMP] = sdf_lamp(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_HESSE){ return sdf_hesse(p); }
    if(id == ID_CHMUTOV){ return sdf_chmutov(p); }
    if(id == ID_LAMP){ return sdf_lamp(p); }
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_HESSE){ return material_hesse(p, n); }
    if(id == ID_CHMUTOV){ return material_chmutov(p, n); }
    if(id == ID_LAMP){ return material_lamp(p, n); }
    return material_room(p, n);
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;
    float b_hesse = bound_hesse(p);
    d = min(d, (b_hesse > BOUND_MARGIN) ? b_hesse : sdf_hesse(p));
    float b_chmutov = bound_chmutov(p);
    d = min(d, (b_chmutov > BOUND_MARGIN) ? b_chmutov : sdf_chmutov(p));
    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_lamp(tv));
    d = min(d, trace_room(tv));
    return d;
}

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LAMP_P; r = 1.4;
}
