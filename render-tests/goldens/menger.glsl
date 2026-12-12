//--- library: glsl/shapes/fractals/menger.glsl ---
//----------------------------------------------------------------------------
// menger: the Menger sponge (Inigo Quilez's), `size` across.
//
// Start with a box. At each of seven scales, fold space into a 3x3x3 cell
// and remove a cross of three square tubes. The scale triples each time.
//----------------------------------------------------------------------------


//the box the iteration uses. It is not primitives/box.glsl: this one is too
//small outside the box, and the estimate is tuned to it.
float menger_box(vec3 p, vec3 b){
    vec3  d  = abs(p) - b;
    float mc = max(d.x, max(d.y, d.z));
    return min(mc, length(max(d, 0.0)));
}


// p is in the sponge's own coordinates, with the origin at the centre
float mengerDistance(vec3 p, float size){
    vec3  q = p/size;
    float d = menger_box(q, vec3(1.0));

    float s = 1.0;
    for(int m = 0; m < 7; m++){
        vec3 a = mod(q*s, 2.0) - 1.0;
        s *= 3.0;
        vec3 r = abs(1.0 - 3.0*abs(a));

        //the cross of three square tubes removed from this cell
        float da = max(r.x, r.y);
        float db = max(r.y, r.z);
        float dc = max(r.z, r.x);
        float c  = (min(da, min(db, dc)) - 1.0)/s;

        d = max(d, c);
    }
    return size*d;
}


// the sponge stays inside its box, whose corners are at sqrt(3) = 1.7321.
// 1.9 leaves a margin.
float mengerBound(vec3 p, float size){
    return length(p) - 1.9*size;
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

const int ID_SPONGE = 0;
const int ID_KEY = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

//--- sponge ------------------------------------------------------------

const vec3 SPONGE_P = vec3(0.0, 3.2, 0.0);

float sdf_sponge(vec3 p){
    vec3 q = p - SPONGE_P;
    return mengerDistance(q, spongeSize);
}

float bound_sponge(vec3 p){
    vec3 q = p - SPONGE_P;
    return mengerBound(q, spongeSize);
}

Material material_sponge(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //matte
    m.surface.diffuse = vec3(0.78, 0.73, 0.65);
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(7.0, 13.0, 10.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 2.8);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 2.8);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 145.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 10.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.0, 10.0, 24.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.0, 10.0, 24.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.0, 10.0, 24.0));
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
    gSDF[ID_SPONGE] = sdf_sponge(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_SPONGE) return sdf_sponge(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_SPONGE) return material_sponge(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_sponge = bound_sponge(p);
    d = min(d, (b_sponge > BOUND_MARGIN) ? b_sponge : sdf_sponge(p));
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
    c = KEY_P; r = 2.8;
}
