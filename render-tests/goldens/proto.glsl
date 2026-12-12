//--- library: (the scene) tumbler ---
//----------------------------------------------------------------------------
// tumbler: a straight glass and the drink in it. Two regions from one call:
// the cup is a cylinder with a cylinder taken out, and the drink is that
// inner cylinder cut off at the waterline.
//----------------------------------------------------------------------------


const float CUP_R   = 1.1;             //outer radius
const float CUP_H   = 1.3;             //outer half-height
const float CAV_R   = 0.95;            //cavity radius  -> 0.15 wall
const float CAV_H   = 1.15;            //cavity half-height
const float CAV_Y   = 0.3;             //cavity centre, raised to leave a base
const float WATER_Y = 0.5;             //waterline, in cup-local y


// p is in the glass's own coordinates, with the origin at the centre of the cup
void tumblerDistance(vec3 p, out float cup, out float drink){
    float outer  = cylinderDistance(p, CUP_R, CUP_H, 0.08);
    float cavity = cylinderDistance(p - vec3(0.0, CAV_Y, 0.0), CAV_R, CAV_H, 0.05);
    cup   = max(outer, -cavity);
    drink = max(cavity, p.y - WATER_Y);
}


float tumblerBound(vec3 p){
    return cylinderSlab(p, CUP_R + 0.15, CUP_H + 0.15);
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

const int ID_TUMBLER_CUP = 0;
const int ID_TUMBLER_DRINK = 1;
const int ID_MARBLE = 2;
const int ID_ROCK = 3;
const int ID_LAMP = 4;
const int ID_ROOM = 5;

const int N_OBJ = 6;
float gSDF[N_OBJ];

float rockHeight(vec3 q){
    return fbm2(2.5*q) - 0.5;
}

float veining(vec3 q){
    return veins(q, 3.5, 4.0);
}

//--- tumbler -----------------------------------------------------------

const vec3 TUMBLER_P = vec3(-2.9, 1.3, 0.0);

void sdf_tumbler(vec3 p, out float tumbler_cup, out float tumbler_drink){
    vec3 q = p - TUMBLER_P;
    tumblerDistance(q, tumbler_cup, tumbler_drink);
}

float sdf_tumbler_cup(vec3 p){
    float tumbler_cup, tumbler_drink;
    sdf_tumbler(p, tumbler_cup, tumbler_drink);
    return tumbler_cup;
}

float sdf_tumbler_drink(vec3 p){
    float tumbler_cup, tumbler_drink;
    sdf_tumbler(p, tumbler_cup, tumbler_drink);
    return tumbler_drink;
}

float bound_tumbler(vec3 p){
    vec3 q = p - TUMBLER_P;
    return tumblerBound(q);
}

Material material_tumbler_cup(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = absorbFor(vec3(0.86, 0.9, 0.88), 1.2);
    return m;
}

Material material_tumbler_drink(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.34;
    m.medium.absorb    = absorbFor(vec3(0.75, 0.22, 0.12), 0.8);
    return m;
}

//--- marble ------------------------------------------------------------

const vec3 MARBLE_P = vec3(0.0, 1.3, 0.0);

float sdf_marble(vec3 p){
    vec3 q = p - MARBLE_P;
    return ballDistance(q, 1.3);
}

float trace_marble(Ray ray){
    return ballTrace(ray, MARBLE_P, 1.3);
}

Material material_marble(vec3 p, inout vec3 n){
    vec3 q = p - MARBLE_P;
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = mix(vec3(0.93, 0.90, 0.85), vec3(0.25, 0.30, 0.42), veining(q));
    m.surface.roughness = sq(mix(0.02, 0.4, veining(q)));
    m.surface.gloss     = polish*(1.0 - 0.7*veining(q));
    return m;
}

//--- rock --------------------------------------------------------------

const vec3 ROCK_P = vec3(2.9, 1.35, 0.0);

float sdf_rock(vec3 p){
    vec3 q = p - ROCK_P;
    float d = ballDistance(q, 1.05);
    return (d + 0.18*rockHeight(q))/(1.0 + 0.18*(2.01*2.5));
}

float bound_rock(vec3 p){
    vec3 q = p - ROCK_P;
    float d = ballDistance(q, 1.05);
    return d - 0.5*0.18;
}

Material material_rock(vec3 p, inout vec3 n){
    vec3 q = p - ROCK_P;
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = mix(vec3(0.38, 0.35, 0.32), vec3(0.55, 0.52, 0.47), fbm(4.0*q));
    m.surface.roughness = 0.3025;
    m.surface.gloss     = 0.03;
    return m;
}

//--- lamp --------------------------------------------------------------

const vec3 LAMP_P = vec3(-1.5, 8.2, 3.5);

float sdf_lamp(vec3 p){
    vec3 q = p - LAMP_P;
    return ballDistance(q, 0.9);
}

float trace_lamp(Ray ray){
    return ballTrace(ray, LAMP_P, 0.9);
}

Material material_lamp(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = lampPower*vec3(1.0, 0.94, 0.86);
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

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(10.0, 6.0, 10.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(10.0, 6.0, 10.0));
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
    sdf_tumbler(p, gSDF[ID_TUMBLER_CUP], gSDF[ID_TUMBLER_DRINK]);
    gSDF[ID_MARBLE] = sdf_marble(p);
    gSDF[ID_ROCK] = sdf_rock(p);
    gSDF[ID_LAMP] = sdf_lamp(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_TUMBLER_CUP) return sdf_tumbler_cup(p);
    if(id == ID_TUMBLER_DRINK) return sdf_tumbler_drink(p);
    if(id == ID_MARBLE) return sdf_marble(p);
    if(id == ID_ROCK) return sdf_rock(p);
    if(id == ID_LAMP) return sdf_lamp(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_TUMBLER_CUP) return material_tumbler_cup(p, n);
    if(id == ID_TUMBLER_DRINK) return material_tumbler_drink(p, n);
    if(id == ID_MARBLE) return material_marble(p, n);
    if(id == ID_ROCK) return material_rock(p, n);
    if(id == ID_LAMP) return material_lamp(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_tumbler = bound_tumbler(p);
    if(b_tumbler > BOUND_MARGIN){ d = min(d, b_tumbler); }
    else{
        float tumbler_cup, tumbler_drink;
        sdf_tumbler(p, tumbler_cup, tumbler_drink);
        d = min(d, min(tumbler_cup, tumbler_drink));
    }
    float b_rock = bound_rock(p);
    d = min(d, (b_rock > BOUND_MARGIN) ? b_rock : sdf_rock(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_marble(ray));
    d = min(d, trace_lamp(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LAMP_P; r = 0.9;
}
