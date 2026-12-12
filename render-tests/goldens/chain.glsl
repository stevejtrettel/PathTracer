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

const int ID_MESA = 0;
const int ID_BEADS = 1;
const int ID_PILLAR = 2;
const int ID_HUSK = 3;
const int ID_DICE = 4;
const int ID_REEF = 5;
const int ID_LAMP = 6;
const int ID_ROOM = 7;

const int N_OBJ = 8;
float gSDF[N_OBJ];

//--- mesa --------------------------------------------------------------

const vec3 MESA_P = vec3(-4.0, 1.9, -1.5);

float sdf_mesa(vec3 p){
    vec3 q = p - MESA_P;
    float d = sphereDistance(q, 1.9);
    float d2 = opCarveFbm(q, d, 6, erosion, 0.5, bite, 0.0);
    vec3 q2 = q - vec3(0.0, 0.9, 0.0);
    return smax(d2, planeDistance(q2, vec3(0.0, 1.0, 0.0)), 0.05);
}

float bound_mesa(vec3 p){
    vec3 q = p - MESA_P;
    float d = sphereDistance(q, 1.9);
    vec3 q2 = q - vec3(0.0, 0.9, 0.0);
    return max(d, planeDistance(q2, vec3(0.0, 1.0, 0.0)));
}

Material material_mesa(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surf.diffuse   = vec3(0.52, 0.47, 0.4);
    m.surf.roughness = 0.3025;
    m.surf.gloss     = 0.02;
    return m;
}

//--- beads -------------------------------------------------------------

const vec3 BEADS_P = vec3(3.6, 0.32, -2.6);

float sdf_beads(vec3 p){
    vec3 q = p - BEADS_P;
    vec3 q2 = opRepLim(q, 1.0, vec3(3.0, 0.0, 3.0));
    float d = sphereDistance(q2, 0.32);
    return max(d, sphereDistance(q, 2.4));
}

float bound_beads(vec3 p){
    vec3 q = p - BEADS_P;
    return sphereDistance(q, 2.4);
}

Material material_beads(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surf.diffuse   = vec3(0.78, 0.26, 0.22);
    m.surf.roughness = 0.04;
    m.surf.gloss     = 0.1;
    return m;
}

//--- pillar ------------------------------------------------------------

const vec3 PILLAR_P = vec3(-0.6, 1.2, 0.6);

float sdf_pillar(vec3 p){
    vec3 q = p - PILLAR_P;
    vec3 q2 = opRadialY(q, float(segments));
    float d = boxDistance(q2, vec3(0.35, 1.2, 0.35));
    return opCarveFbm(q2, d, 6, erosion, 0.5, bite, 17.0);
}

float bound_pillar(vec3 p){
    vec3 q = p - PILLAR_P;
    vec3 q2 = opRadialY(q, float(segments));
    return boxDistance(q2, vec3(0.35, 1.2, 0.35));
}

Material material_pillar(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //matte
    m.surf.diffuse = vec3(0.72, 0.68, 0.6);
    return m;
}

//--- husk --------------------------------------------------------------

const vec3 HUSK_P = vec3(3.2, 1.5, 1.8);

float sdf_husk(vec3 p){
    vec3 q = p - HUSK_P;
    float d = gemDistance(q, 1.4);
    vec3 q2 = q - vec3(0.0, 0.0, 1.2);
    float d2 = max(d, boxDistance(q2, vec3(2.0, 2.0, 1.0)));
    return abs(d2) - thickness;
}

float bound_husk(vec3 p){
    vec3 q = p - HUSK_P;
    float d = gemBound(q, 1.4);
    vec3 q2 = q - vec3(0.0, 0.0, 1.2);
    float d2 = max(d, boxDistance(q2, vec3(2.0, 2.0, 1.0)));
    return d2 - thickness;
}

Material material_husk(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surf.diffuse   = vec3(0.92, 0.8, 0.52);
    m.surf.specular  = vec3(0.92, 0.8, 0.52);
    m.surf.roughness = 0.0625;
    m.surf.gloss     = 1.0;
    return m;
}

//--- dice --------------------------------------------------------------

const vec3 DICE_P = vec3(-2.2, 1.0, 3.2);

float sdf_dice(vec3 p){
    vec3 q = p - DICE_P;
    float d = boxDistance(q, vec3(1.0));
    vec3 q2 = q - vec3(0.7);
    return opSmoothSubtract(d, sphereDistance(q2, 1.25), 0.08);
}

float bound_dice(vec3 p){
    vec3 q = p - DICE_P;
    return boxDistance(q, vec3(1.0));
}

Material material_dice(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surf.transmit   = 1.0;
    m.interior.ior    = 1.5;
    m.interior.absorb = vec3(0.03, 0.005, 0.02);
    return m;
}

//--- reef --------------------------------------------------------------

const vec3 REEF_P = vec3(0.9, 0.85, 3.6);

float sdf_reef(vec3 p){
    vec3 q = p - REEF_P;
    float d = boxDistance(q, vec3(0.85));
    return opAccreteFbm(q, d, 6, erosion, 0.5, bite, 41.0);
}

float bound_reef(vec3 p){
    vec3 q = p - REEF_P;
    float d = boxDistance(q, vec3(0.85));
    return d - (ACCRETE_REACH + 0.25*bite)/(1.0 - 0.5);
}

Material material_reef(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surf.diffuse   = vec3(0.3, 0.5, 0.46);
    m.surf.roughness = 0.16;
    m.surf.gloss     = 0.04;
    return m;
}

//--- lamp --------------------------------------------------------------

const vec3 LAMP_P = vec3(-4.0, 8.5, 5.0);

float sdf_lamp(vec3 p){
    vec3 q = p - LAMP_P;
    return sphereDistance(q, 1.4);
}

float trace_lamp(Ray ray){
    return sphereTrace(ray, LAMP_P, 1.4);
}

Material material_lamp(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surf.emit = lampPower*vec3(1.0, 0.95, 0.88);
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
        m.surf.emit = roomLight*vec3(1.0);
        return m;
    }
    if(faceData == ROOM_FLOOR){
        Material m = defaultMaterial();  //matte
        m.surf.diffuse = floorColor;
        return m;
    }
    if(faceData == ROOM_LEFT){
        Material m = defaultMaterial();  //matte
        m.surf.diffuse = warmColor;
        return m;
    }
    if(faceData == ROOM_RIGHT){
        Material m = defaultMaterial();  //matte
        m.surf.diffuse = coolColor;
        return m;
    }
    Material m = defaultMaterial();  //matte
    m.surf.diffuse = wallColor;
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_MESA] = sdf_mesa(p);
    gSDF[ID_BEADS] = sdf_beads(p);
    gSDF[ID_PILLAR] = sdf_pillar(p);
    gSDF[ID_HUSK] = sdf_husk(p);
    gSDF[ID_DICE] = sdf_dice(p);
    gSDF[ID_REEF] = sdf_reef(p);
    gSDF[ID_LAMP] = sdf_lamp(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_MESA) return sdf_mesa(p);
    if(id == ID_BEADS) return sdf_beads(p);
    if(id == ID_PILLAR) return sdf_pillar(p);
    if(id == ID_HUSK) return sdf_husk(p);
    if(id == ID_DICE) return sdf_dice(p);
    if(id == ID_REEF) return sdf_reef(p);
    if(id == ID_LAMP) return sdf_lamp(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_MESA) return material_mesa(p, n);
    if(id == ID_BEADS) return material_beads(p, n);
    if(id == ID_PILLAR) return material_pillar(p, n);
    if(id == ID_HUSK) return material_husk(p, n);
    if(id == ID_DICE) return material_dice(p, n);
    if(id == ID_REEF) return material_reef(p, n);
    if(id == ID_LAMP) return material_lamp(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_mesa = bound_mesa(p);
    d = min(d, (b_mesa > BOUND_MARGIN) ? b_mesa : sdf_mesa(p));
    float b_beads = bound_beads(p);
    d = min(d, (b_beads > BOUND_MARGIN) ? b_beads : sdf_beads(p));
    float b_pillar = bound_pillar(p);
    d = min(d, (b_pillar > BOUND_MARGIN) ? b_pillar : sdf_pillar(p));
    float b_husk = bound_husk(p);
    d = min(d, (b_husk > BOUND_MARGIN) ? b_husk : sdf_husk(p));
    float b_dice = bound_dice(p);
    d = min(d, (b_dice > BOUND_MARGIN) ? b_dice : sdf_dice(p));
    float b_reef = bound_reef(p);
    d = min(d, (b_reef > BOUND_MARGIN) ? b_reef : sdf_reef(p));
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
