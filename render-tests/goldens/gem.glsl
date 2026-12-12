//--- library: glsl/shapes/models/gem.glsl ---
//----------------------------------------------------------------------------
// gem: a cut stone, with girdle radius `size`.
//
// Eight crown facets rise to an octagonal table. Eight pavilion facets fall
// to the point, turned half a sector so the two rings alternate. An octagonal
// band runs round the girdle. It is an intersection of planes: folding the
// angle into one wedge makes r*cos(folded angle) cover every rotated copy of
// a facet, so the max over the planes is an exact convex distance.
//
// At unit size: girdle radius 1, table at y = 0.38, point at (0, -0.85).
//----------------------------------------------------------------------------


//fold the angle into the wedge of width `sector` about `phase`, and return r*cos of it
float gem_support(float r, float ang, float sector, float phase){
    float a = mod(ang + phase + 0.5*sector, sector) - 0.5*sector;
    return r*cos(a);
}


// p is in the gem's own coordinates, with the origin at the centre of the girdle
float gemDistance(vec3 p, float size){
    p /= size;
    float r   = length(p.xz);
    float ang = atan(p.z, p.x);
    const float sector = 2.*PI/8.;

    float rc = gem_support(r, ang, sector, 0.);            //the wedge for the crown and girdle
    float rp = gem_support(r, ang, sector, 0.5*sector);    //the wedge for the pavilion, half a sector round

    float table    = p.y - 0.38;
    float girdle   = rc - 1.;
    float crown    = dot(vec2(rc, p.y), vec2(0.5547, 0.8321)) - 0.6213;
    float pavilion = dot(vec2(rp, p.y), vec2(0.6247, -0.7809)) - 0.6637;

    return size * max( max(table, girdle), max(crown, pavilion) );
}


// bounding sphere: the corners of the girdle reach r = 1.082, and the rest is inside
float gemBound(vec3 p, float size){
    return length(p) - 1.15*size;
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

const int ID_STONE = 0;
const int ID_KEYLIGHT = 1;
const int ID_RIMLIGHT = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

//--- stone -------------------------------------------------------------

const vec3 STONE_P = vec3(0.0, 2.3, 0.0);

vec3 toLocal_stone(vec3 p){
    return (p - STONE_P)*rot3AxisAngle(normalize(vec3(0.0, 0.0, 1.0)), gemTilt);
}

float sdf_stone(vec3 p){
    vec3 q = toLocal_stone(p);
    return gemDistance(q, 2.0);
}

float bound_stone(vec3 p){
    vec3 q = toLocal_stone(p);
    return gemBound(q, 2.0);
}

Material material_stone(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = ior;
    m.medium.absorb    = vec3(0.0);
    return m;
}

//--- keyLight ----------------------------------------------------------

const vec3 KEYLIGHT_P = vec3(6.0, 10.0, -7.0);

float sdf_keyLight(vec3 p){
    vec3 q = p - KEYLIGHT_P;
    return ballDistance(q, 0.7);
}

float trace_keyLight(Ray ray){
    return ballTrace(ray, KEYLIGHT_P, 0.7);
}

Material material_keyLight(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = lightPower*vec3(1.0);
    return m;
}

//--- rimLight ----------------------------------------------------------

const vec3 RIMLIGHT_P = vec3(-8.0, 6.0, 4.0);

float sdf_rimLight(vec3 p){
    vec3 q = p - RIMLIGHT_P;
    return ballDistance(q, 0.5);
}

float trace_rimLight(Ray ray){
    return ballTrace(ray, RIMLIGHT_P, 0.5);
}

Material material_rimLight(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 0.4*lightPower*vec3(1.0);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 11.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(16.0, 11.0, 16.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(16.0, 11.0, 16.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(16.0, 11.0, 16.0));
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
    gSDF[ID_STONE] = sdf_stone(p);
    gSDF[ID_KEYLIGHT] = sdf_keyLight(p);
    gSDF[ID_RIMLIGHT] = sdf_rimLight(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_STONE) return sdf_stone(p);
    if(id == ID_KEYLIGHT) return sdf_keyLight(p);
    if(id == ID_RIMLIGHT) return sdf_rimLight(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_STONE) return material_stone(p, n);
    if(id == ID_KEYLIGHT) return material_keyLight(p, n);
    if(id == ID_RIMLIGHT) return material_rimLight(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_stone = bound_stone(p);
    d = min(d, (b_stone > BOUND_MARGIN) ? b_stone : sdf_stone(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_keyLight(ray));
    d = min(d, trace_rimLight(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 2; }

void lightSphere(int i, out vec3 c, out float r){
    if(i == 0){ c = KEYLIGHT_P; r = 0.7; return; }
    c = RIMLIGHT_P; r = 0.5;
}
