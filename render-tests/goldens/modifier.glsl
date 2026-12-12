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

const int ID_DRILLED = 0;
const int ID_HALO = 1;
const int ID_LAMP = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

//--- drilled -----------------------------------------------------------

const vec3 DRILLED_P = vec3(-1.8, 1.0, 0.0);

float sdf_drilled(vec3 p){
    vec3 q = p - DRILLED_P;
    float d = ballDistance(q, 1.0);
    return smax(d, 0.45 - length(q.xz), bite);
}

float bound_drilled(vec3 p){
    vec3 q = p - DRILLED_P;
    return ballDistance(q, 1.0);
}

Material material_drilled(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.72, 0.34, 0.22);
    m.surface.roughness = 0.09;
    m.surface.gloss     = 0.06;
    return m;
}

//--- halo --------------------------------------------------------------

const vec3 HALO_P = vec3(1.9, 1.5, 0.4);

float sdf_halo(vec3 p){
    vec3 q = p - HALO_P;
    float d = gemDistance(q, 1.3);
    float d2 = min(d, abs(d - gap) - 0.04);
    return opSubtract(d2, halfSpaceDistance(q, vec3(0.0, 0.0, -1.0)));
}

float bound_halo(vec3 p){
    vec3 q = p - HALO_P;
    float d = gemDistance(q, 1.3);
    return d - 0.64;
}

Material material_halo(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.32, 0.42, 0.58);
    m.surface.roughness = 0.1225;
    m.surface.gloss     = 0.08;
    return m;
}

//--- lamp --------------------------------------------------------------

const vec3 LAMP_P = vec3(-4.0, 8.5, 5.0);

float sdf_lamp(vec3 p){
    vec3 q = p - LAMP_P;
    return ballDistance(q, 1.4);
}

float trace_lamp(Ray ray){
    return ballTrace(ray, LAMP_P, 1.4);
}

Material material_lamp(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = lampPower*vec3(1.0, 0.95, 0.88);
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
    gSDF[ID_DRILLED] = sdf_drilled(p);
    gSDF[ID_HALO] = sdf_halo(p);
    gSDF[ID_LAMP] = sdf_lamp(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_DRILLED) return sdf_drilled(p);
    if(id == ID_HALO) return sdf_halo(p);
    if(id == ID_LAMP) return sdf_lamp(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_DRILLED) return material_drilled(p, n);
    if(id == ID_HALO) return material_halo(p, n);
    if(id == ID_LAMP) return material_lamp(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_drilled = bound_drilled(p);
    d = min(d, (b_drilled > BOUND_MARGIN) ? b_drilled : sdf_drilled(p));
    float b_halo = bound_halo(p);
    d = min(d, (b_halo > BOUND_MARGIN) ? b_halo : sdf_halo(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_lamp(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LAMP_P; r = 1.4;
}
