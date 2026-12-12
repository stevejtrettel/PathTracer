//--- library: glsl/shapes/models/hypDod.glsl ---
//----------------------------------------------------------------------------
// hypDod: the right-angled dodecahedron of H^3, in the ball (Poincaré) model.
//
// In the ball model a hyperbolic plane is a Euclidean sphere that meets the
// unit sphere at right angles. So the solid is the unit ball with twelve such
// spheres removed, one for each face.
//
// A face sphere at distance d with radius r meets the unit sphere at right
// angles when d^2 = r^2 + 1. For the right-angled dodecahedron, c = 2/phi
// gives r = sqrt(c) and d = sqrt(c + 1). So there is no size parameter.
//
// The faces point in the icosahedron's vertex directions, (0, ±1, ±phi)
// cycled, as in primitives/dodecahedron.glsl.
//
// `rCent` removes a sphere from the middle, leaving a shell. At rCent <= 0
// the solid is whole.
//----------------------------------------------------------------------------


// the six face directions, up to sign: (0, 1, phi) cycled over the axes and
// normalized. phi = 1.6180340 and |(0, 1, phi)| = 1.9021130.
const vec3 HYPDOD_FACES[6] = vec3[6](
    vec3( 0.0,        0.5257311,  0.8506508),
    vec3( 0.8506508,  0.0,        0.5257311),
    vec3( 0.5257311,  0.8506508,  0.0),
    vec3( 0.0,       -0.5257311,  0.8506508),
    vec3( 0.8506508,  0.0,       -0.5257311),
    vec3(-0.5257311,  0.8506508,  0.0)
);


// p is in the solid's own coordinates, with the origin at the centre of the ball
float hypDodDistance(vec3 p, float rCent){
    const float HYPDOD_R = 1.1117859;                    // sqrt(c),     c = 2/phi
    const float HYPDOD_D = 1.4953488;                    // sqrt(c + 1)

    float dist = length(p) - 1.0;                        //the unit ball

    //remove the twelve face spheres: each direction and its opposite
    for(int i = 0; i < 6; i++){
        vec3 v = HYPDOD_FACES[i];
        dist = max(dist, -(length(p - HYPDOD_D*v) - HYPDOD_R));
        dist = max(dist, -(length(p + HYPDOD_D*v) - HYPDOD_R));
    }

    //remove the middle, if asked
    if(rCent > 0.0){
        dist = smax(dist, rCent - length(p), 0.1);
    }
    return dist;
}


// the solid is the unit ball with parts removed, so the unit ball contains it
float hypDodBound(vec3 p, float rCent){
    return length(p) - 1.0;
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

const int ID_CORE = 0;
const int ID_MARBLE = 1;
const int ID_KEY = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

//--- core --------------------------------------------------------------

const vec3 CORE_P = vec3(0.0, 2.6, 0.0);

vec3 toLocal_core(vec3 p){
    return (p - CORE_P)/vec3(2.5);
}

float sdf_core(vec3 p){
    vec3 q = toLocal_core(p);
    return hypDodDistance(q, coreRadius)*2.5;
}

float bound_core(vec3 p){
    vec3 q = toLocal_core(p);
    return hypDodBound(q, coreRadius)*2.5;
}

Material material_core(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 2.5;
    m.medium.absorb    = absorbFor(vec3(0.69, 0.35, 0.33), 1.0);
    return m;
}

//--- marble ------------------------------------------------------------

const vec3 MARBLE_P = vec3(0.0, 2.6, 0.0);

vec3 toLocal_marble(vec3 p){
    return (p - MARBLE_P)/vec3(2.5);
}

float sdf_marble(vec3 p){
    vec3 q = toLocal_marble(p);
    return ballDistance(q, 1.0)*2.5;
}

Material material_marble(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = vec3(0.06, 0.01, 0.04);
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(-8.0, 9.0, 6.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 2.0);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 2.0);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 220.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 5.75, -5.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(20.0, 8.25, 15.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(20.0, 8.25, 15.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(20.0, 8.25, 15.0));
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
    gSDF[ID_CORE] = sdf_core(p);
    gSDF[ID_MARBLE] = sdf_marble(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_CORE) return sdf_core(p);
    if(id == ID_MARBLE) return sdf_marble(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_CORE) return material_core(p, n);
    if(id == ID_MARBLE) return material_marble(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_core = bound_core(p);
    d = min(d, (b_core > BOUND_MARGIN) ? b_core : sdf_core(p));
    d = min(d, max(sdf_marble(p), -sdf_core(p)));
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
    c = KEY_P; r = 2.0;
}
