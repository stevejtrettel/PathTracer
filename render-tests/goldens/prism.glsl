//--- library: glsl/shapes/primitives/triangle.glsl ---
//----------------------------------------------------------------------------
// triangle: a prism with an equilateral triangle as its cross-section,
// `side` across and `thickness` deep along z. The shape of a glass prism for
// splitting light.
//----------------------------------------------------------------------------


// p is in the prism's own coordinates, with the origin at the centroid. The
// triangle is in the xy plane. 0.86602 = cos(30°).
float triangleDistance(vec3 p, float side, float thickness){
    vec3 q = abs(p);
    return max(q.z - thickness, max(q.x*0.86602 + p.y*0.5, -p.y) - side*0.5);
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

const int ID_PRISM = 0;
const int ID_LIGHT = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

//--- prism -------------------------------------------------------------

const vec3 PRISM_P = vec3(0.0, 2.0, 0.0);

vec3 toLocal_prism(vec3 p){
    return (p - PRISM_P)*rot3AxisAngle(normalize(vec3(0.0, 0.0, 1.0)), 12.0);
}

float sdf_prism(vec3 p){
    vec3 q = toLocal_prism(p);
    return triangleDistance(q, 4.0, 2.5);
}

Material material_prism(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = ior;
    m.medium.absorb    = vec3(0.0);
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(9.0, 4.0, -12.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 1.5);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 1.5);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = lightPower*vec3(1.0);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 12.0, 1.5);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(30.0, 14.0, 31.5));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(30.0, 14.0, 31.5));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(30.0, 14.0, 31.5));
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
    gSDF[ID_PRISM] = sdf_prism(p);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_PRISM) return sdf_prism(p);
    if(id == ID_LIGHT) return sdf_light(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_PRISM) return material_prism(p, n);
    if(id == ID_LIGHT) return material_light(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_prism(p));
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
