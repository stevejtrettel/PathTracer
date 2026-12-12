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

const int ID_LENS = 0;
const int ID_BACKLIGHT = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

float indexField_lens(vec3 q){
    return sqrt(max(2.0 - dot(q, q)/9.0, 0.0));
}

//--- lens --------------------------------------------------------------

const vec3 LENS_P = vec3(0.0, 3.0, 0.0);

float sdf_lens(vec3 p){
    vec3 q = p - LENS_P;
    return ballDistance(q, 3.0);
}

Material material_lens(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = indexField_lens(p - LENS_P);
    m.medium.absorb    = vec3(0.0);
    return m;
}

//--- backlight ---------------------------------------------------------

const vec3 BACKLIGHT_P = vec3(6.0, 4.0, -14.0);

float sdf_backlight(vec3 p){
    vec3 q = p - BACKLIGHT_P;
    return ballDistance(q, 6.0);
}

float trace_backlight(Ray ray){
    return ballTrace(ray, BACKLIGHT_P, 6.0);
}

Material material_backlight(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = lightPower*vec3(1.0);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 13.0, -6.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(30.0, 15.0, 24.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(30.0, 15.0, 24.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(30.0, 15.0, 24.0));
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
    gSDF[ID_LENS] = sdf_lens(p);
    gSDF[ID_BACKLIGHT] = sdf_backlight(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_LENS) return sdf_lens(p);
    if(id == ID_BACKLIGHT) return sdf_backlight(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_LENS) return material_lens(p, n);
    if(id == ID_BACKLIGHT) return material_backlight(p, n);
    return material_room(p, n);
}

bool isMedium(int id){ return id == ID_LENS; }

float indexFieldOf(int id, vec3 p){
    if(id == ID_LENS) return indexField_lens(p - LENS_P);
    return 1.0;
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_lens(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_backlight(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = BACKLIGHT_P; r = 6.0;
}
