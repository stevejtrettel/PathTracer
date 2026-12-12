//--- library: glsl/shapes/models/bottleTorus.glsl ---
//----------------------------------------------------------------------------
// bottleTorus: a torus for the base and a cone for the neck, joined smoothly
// and hollowed to a glass wall.
//----------------------------------------------------------------------------


// p is in the bottle's own coordinates, with the origin at the centre of the torus
float bottleTorusDistance(vec3 p, float outer, float inner, float height,
                          float base, float flare, float smoothing, float thickness){
    vec3  conePos = p - vec3(0.0, outer + inner + height, 0.0);
    float torusD  = torusDistance(p, outer, inner);
    float neck    = coneDistance(conePos, 0.8*height, base, flare*base);
    float solid   = opSmoothUnion(torusD, neck, smoothing);
    float shell   = opOnion(solid, thickness);          //hollow it to a wall
    float top     = conePos.y - 1.7;                         //cut the neck open
    return opSmoothIntersect(shell, top, thickness);
}


// a bounding cylinder over the ring and the neck
float bottleTorusBound(vec3 p, float outer, float inner, float height, float thickness){
    return cylinderSlab(p, outer + inner + thickness + 0.3,
                           outer + inner + height + 2.5 + thickness);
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

const int ID_DONUT = 0;
const int ID_LACQUER = 1;
const int ID_LIGHT = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

//--- donut -------------------------------------------------------------

const vec3 DONUT_P = vec3(0.0, 1.0, 0.0);

float sdf_donut(vec3 p){
    vec3 q = p - DONUT_P;
    return bottleTorusDistance(q, 2.0, 1.2, 2.5, 0.3, 6.0, 2.75, 0.08);
}

float bound_donut(vec3 p){
    vec3 q = p - DONUT_P;
    return bottleTorusBound(q, 2.0, 1.2, 2.5, 0.08);
}

Material material_donut(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //subsurface
    m.surface.roughness   = 0.0;
    m.surface.transmit    = 1.0;
    m.medium.ior          = 1.6;
    m.medium.absorb       = 0.3*vec3(0.3, 0.05, 0.2);
    m.medium.meanFreePath = 0.02;
    m.medium.scatter      = sssScatter;
    return m;
}

//--- lacquer -----------------------------------------------------------

const vec3 LACQUER_P = vec3(0.0, 1.0, 0.0);

float sdf_lacquer(vec3 p){
    vec3 q = p - LACQUER_P;
    return bottleTorusDistance(q, 2.0, 1.2, 2.5, 0.3, 6.0, 2.75, 0.3);
}

float bound_lacquer(vec3 p){
    vec3 q = p - LACQUER_P;
    return bottleTorusBound(q, 2.0, 1.2, 2.5, 0.3);
}

Material material_lacquer(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.gloss    = 0.05;
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.4;
    m.medium.absorb    = vec3(0.0);
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-12.0, 8.0, 2.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 1.5);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 1.5);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 60.0*vec3(1.0);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(-5.75, 5.75, -5.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.25, 8.25, 15.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.25, 8.25, 15.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.25, 8.25, 15.0));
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
    gSDF[ID_DONUT] = sdf_donut(p);
    gSDF[ID_LACQUER] = sdf_lacquer(p);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_DONUT) return sdf_donut(p);
    if(id == ID_LACQUER) return sdf_lacquer(p);
    if(id == ID_LIGHT) return sdf_light(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_DONUT) return material_donut(p, n);
    if(id == ID_LACQUER) return material_lacquer(p, n);
    if(id == ID_LIGHT) return material_light(p, n);
    return material_room(p, n);
}

bool insideOf(int id, vec3 p){
    if(id == ID_DONUT) return sdf_donut(p) < 0.0;
    if(id == ID_LACQUER) return sdf_lacquer(p) < 0.0 && sdf_donut(p) >= 0.0;
    if(id == ID_LIGHT) return sdf_light(p) < 0.0;
    if(id == ID_ROOM) return sdf_room(p) < 0.0;
    return false;
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_donut = bound_donut(p);
    d = min(d, (b_donut > BOUND_MARGIN) ? b_donut : sdf_donut(p));
    float b_lacquer = bound_lacquer(p);
    d = min(d, (b_lacquer > BOUND_MARGIN) ? b_lacquer : max(sdf_lacquer(p), -sdf_donut(p)));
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
