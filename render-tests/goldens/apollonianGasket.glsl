//--- library: glsl/shapes/fractals/apollonianGasket.glsl ---
//----------------------------------------------------------------------------
// apollonianGasket: a gasket from the same family as fractals/apollonian.glsl.
// This one folds with fract(), at a fixed scale of 1.5, and is deformed by
// shifting the fold (`foldOffset`). It comes out as a ball-shaped packing.
//
// An outer sphere inversion makes the space-filling gasket compact. Distances
// in the inverted coordinates are stretched by 3/|p|^2, so the estimate is
// scaled back by m/3. The result is clipped to the unit ball.
//
// Keep foldOffset near 0.5, about 0.4 to 0.6. Away from that the structure
// fills in until the ball is nearly solid: the share of interior points
// within the default epsilon is 8% at 0.5, 23% at 0.4 and 0.6, and about 98%
// at 0.877, which renders as a smooth sphere.
//----------------------------------------------------------------------------


// p is in the gasket's own coordinates. `radius` is the inversion radius,
// `foldOffset` shifts the fold each iteration and morphs the gasket.
float apollonianGasketDistance(vec3 p, float radius, float foldOffset){
    //the clip to the unit ball
    float ballDist = length(p) - 1.0;

    vec3 q = radius*p;

    //the inversion's scale factor, undone at the end
    float m = dot(q, q);

    q /= dot(q, q);
    q += vec3(1.0);
    q *= 3.0;

    float scale = 1.0;
    const float s = 1.5;

    for(int i = 0; i < 10; i++){
        q = -1.0 + 2.0*fract(0.5*q + foldOffset);

        float r2 = dot(q, q);
        float k  = s/r2;
        q     *= k;
        scale *= k;
    }

    float res  = min(abs(q.z) + abs(q.x), min(abs(q.x) + abs(q.y), abs(q.y) + abs(q.z))) + 0.2;
    //back to the object's units. The point was scaled by radius, 1/m (the
    //inversion), 3, and `scale` (the folds); divide all of that out.
    float dist = 0.25*res/scale * m/3.0/radius;

    return max(dist, ballDist);
}


// the distance ends in max(dist, length(p) - 1), so the unit ball contains it
float apollonianGasketBound(vec3 p, float radius, float foldOffset){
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

const int ID_GASKET = 0;
const int ID_KEY = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

//--- gasket ------------------------------------------------------------

const vec3 GASKET_P = vec3(0.0, 1.8, 0.0);

float sdf_gasket(vec3 p){
    vec3 q = p - GASKET_P;
    return apollonianGasketDistance(q, 1.0, foldOffset);
}

float bound_gasket(vec3 p){
    vec3 q = p - GASKET_P;
    return apollonianGasketBound(q, 1.0, foldOffset);
}

Material material_gasket(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 0.8;
    m.medium.ior       = 1.2;
    m.medium.absorb    = vec3(1.0, 0.415, 0.685);
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(-8.0, 9.0, 5.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 2.0);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 2.0);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 260.0*vec3(0.9);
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
    gSDF[ID_GASKET] = sdf_gasket(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_GASKET) return sdf_gasket(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_GASKET) return material_gasket(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_gasket = bound_gasket(p);
    d = min(d, (b_gasket > BOUND_MARGIN) ? b_gasket : sdf_gasket(p));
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
