//--- library: glsl/shapes/models/kleinBottle.glsl ---
//----------------------------------------------------------------------------
// kleinBottle: a Klein bottle as a surface with a wall of `thickness`, at
// scale `size`. After shadertoy 4ltSW8.
//
// Four pieces, joined: a side handle (a stretched cylinder), a lower base
// (half a torus, the open mouth), a mid base (a stretched torus), and an
// upper handle (half a torus, cut off at a fixed height). Each is hollowed
// with abs(...) - thickness.
//
// `y`, a squared sine of the height, tapers the handle and the mid base
// together so that they meet.
//----------------------------------------------------------------------------


//the bottle at unit scale. `thickness` is half the wall's width.
float kleinBottle_sd(vec3 p, float thickness){
    float d = maxDist;

    p.y += 0.5;
    p.xy *= rot2(PI/2.);

    vec3  q = p + vec3(1. - cos((1. - p.y)/3.*PI), 0, 0);
    float s = sin((1. - p.y)/3.*PI/2.);
    float y = s*s;                                  //not pow(s, 2.), which is undefined for s < 0

    //the side handle: a stretched cylinder, hollowed
    float sideHandle = max(max(abs(length(q.xz) - 0.5 + 0.25*y) - thickness, q.y - 1.0), -q.y - 2.0);
    //the handle's centre and radius both move with height, so this term
    //changes up to 1.545 times as fast as distance (measured). The 0.8 here,
    //with the 0.8 at the end, brings it just under 1. The surface is the same.
    d = min(d, 0.8*sideHandle);

    //the lower base: half a torus, the open mouth
    q = p - vec3(0, 1, 0);
    float lowerBase = max(abs(length(vec2(length(q.xz) - 1.0, q.y)) - 0.5) - thickness, -q.y);
    d = min(d, lowerBase);

    //the mid base: a stretched torus
    q = p;
    float midBase = max(max(abs(length(q.xz) - 1.5 + 1.25*y), q.y - 1.0), -q.y - 2.0) - thickness;
    d = min(d, midBase);

    //the upper handle: half a torus, cut off at a fixed height
    q = p + vec3(1, 2, 0);
    float upperHandle = abs(length(vec2(length(q.xy) - 1.0, q.z)) - 0.25) - thickness;
    upperHandle = max(upperHandle, q.y);
    d = min(d, upperHandle);

    return 0.8*d;
}


// p is in the bottle's own coordinates. The permutation of the axes is how
// the bottle is oriented. `thickness` is a fraction of the unit bottle, so it
// scales with size; 0.05 is a good wall.
float kleinBottleDistance(vec3 p, float size, float thickness){
    vec3 q = vec3(-p.y, p.z, p.x)/size;
    return size*kleinBottle_sd(q, thickness);
}


// bounding sphere: at unit scale the bottle is within radius 5.9
float kleinBottleBound(vec3 p, float size){
    return length(p) - 5.9*size;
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

const int ID_KLEIN = 0;
const int ID_KEY = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

//--- klein -------------------------------------------------------------

const vec3 KLEIN_P = vec3(-1.4, 3.0, 0.0);

vec3 toLocal_klein(vec3 p){
    return (p - KLEIN_P)*rot3AxisAngle(normalize(vec3(0.0, 1.0, 0.0)), 60.0);
}

float sdf_klein(vec3 p){
    vec3 q = toLocal_klein(p);
    return kleinBottleDistance(q, bottleSize, wallThick);
}

float bound_klein(vec3 p){
    vec3 q = toLocal_klein(p);
    return kleinBottleBound(q, bottleSize);
}

Material material_klein(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = 0.1*vec3(0.3, 0.05, 0.2);
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(-12.0, 4.0, 2.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 1.5);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 1.5);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 200.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 10.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.0, 10.0, 22.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.0, 10.0, 22.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.0, 10.0, 22.0));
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
    gSDF[ID_KLEIN] = sdf_klein(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_KLEIN) return sdf_klein(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_KLEIN) return material_klein(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_klein = bound_klein(p);
    d = min(d, (b_klein > BOUND_MARGIN) ? b_klein : sdf_klein(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_key(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = KEY_P; r = 1.5;
}
