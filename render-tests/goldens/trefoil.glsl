//--- library: glsl/shapes/models/trefoil.glsl ---
//----------------------------------------------------------------------------
// trefoil: a trefoil knot as a tube with a square section, `size` across.
//
// The usual construction of a (2,3) torus knot: go to cylindrical coordinates
// about y, move to the tube's centre circle of radius `ring`, and twist the
// cross-section by 1.5 times the angle around. The section comes back to
// itself only after two turns, which closes the curve as a trefoil. A second
// fold in steps of PI/2 makes the section square.
//----------------------------------------------------------------------------


//the returned distance is never more than this
const float TREFOIL_FAR = 100.0;


//2D box distance, for the square section
float trefoil_box2d(vec2 p, vec2 b){
    vec2 d = abs(p) - b;
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0));
}


//2D rotation by a
vec2 trefoil_rot2d(vec2 q, float a){
    return q*cos(a) + q.yx*sin(a)*vec2(-1.0, 1.0);
}


//the knot at unit scale, about a centre circle of radius `ring`
float trefoil_tube(vec3 p, float ring){
    float dMin = TREFOIL_FAR;

    vec3  q = p;
    float a = atan(q.z, q.x);                     //angle about y
    q.xz = vec2(length(q.xz) - ring, q.y);        //to the tube's coordinates
    q.xz = trefoil_rot2d(q.xz, 1.5*a);            //the 3/2 twist, which makes the knot
    q.xz = trefoil_rot2d(q.xz, -PI*(floor(atan(q.z, q.x)/PI + 0.5)));
    q.x -= 1.0;

    float d = length(trefoil_box2d(q.xz, vec2(0.2))) - 0.05;
    if(d < dMin){ dMin = d; }
    return 0.4*dMin;
}


// p is in the knot's own coordinates: origin at the centre, axis y. The
// swizzle stands the knot up.
float trefoilDistance(vec3 p, float size){
    vec3 q = vec3(p.x, -p.z, p.y);
    q /= 0.18*size;
    return trefoil_tube(q, 2.5)*0.18*size;
}


// bounding sphere. The knot was measured to reach 0.677*size; 0.80 leaves a
// margin.
float trefoilBound(vec3 p, float size){
    return length(p) - 0.80*size;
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

const int ID_KNOT = 0;
const int ID_KEY = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

//--- knot --------------------------------------------------------------

const vec3 KNOT_P = vec3(0.0, 5.2, 0.0);

float sdf_knot(vec3 p){
    vec3 q = p - KNOT_P;
    return trefoilDistance(q, knotSize);
}

float bound_knot(vec3 p){
    vec3 q = p - KNOT_P;
    return trefoilBound(q, knotSize);
}

Material material_knot(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //matte
    m.surface.diffuse = vec3(0.8, 0.72, 0.6);
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(8.0, 16.0, 12.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 3.5);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 3.5);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 135.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 11.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(16.0, 11.0, 26.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(16.0, 11.0, 26.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(16.0, 11.0, 26.0));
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
    gSDF[ID_KNOT] = sdf_knot(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_KNOT) return sdf_knot(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_KNOT) return material_knot(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_knot = bound_knot(p);
    d = min(d, (b_knot > BOUND_MARGIN) ? b_knot : sdf_knot(p));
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
    c = KEY_P; r = 3.5;
}
