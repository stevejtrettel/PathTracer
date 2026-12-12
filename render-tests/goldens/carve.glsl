//--- library: glsl/shapes/models/bottle.glsl ---
//----------------------------------------------------------------------------
// bottle: a rounded cylinder for the base and one for the neck, joined
// smoothly, hollowed to a glass wall, with the neck cut open. `bump` adds a
// dimple under the base.
//
// bottleDistance is the glass. bottleCavity is the inside, for a liquid.
//----------------------------------------------------------------------------


//the solid before it is hollowed. The glass and the cavity both come from it.
float bottle_solid(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                   float neckHeight, float rounded, float smoothJoin, float bump){
    float base = cylinderDistance(p, baseRadius, baseHeight, rounded);
    vec3  q    = p - vec3(0.0, baseHeight + neckHeight, 0.0);
    float neck = cylinderDistance(q, neckRadius, neckHeight, rounded);
    float solid = opSmoothUnion(base, neck, smoothJoin);
    if(bump != 0.0){
        float dimple = length(p + vec3(0.0, baseHeight, 0.0)) - 0.25;
        solid = opSmoothIntersect(solid, -dimple, 1.0);             //the dimple
    }
    return solid;
}


// p is in the bottle's own coordinates, with the origin at the centre of the
// base. The glass: the solid hollowed to a wall of `thickness`.
float bottleDistance(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                     float neckHeight, float thickness, float rounded, float smoothJoin, float bump){
    float solid = bottle_solid(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump);
    float shell = opOnion(solid, thickness);
    float top   = (p.y - (baseHeight + neckHeight)) - neckHeight/3.0;   //cut the neck open
    return opSmoothIntersect(shell, top, thickness);
}


// the cavity: the solid moved in by the wall
float bottleCavity(vec3 p, float baseRadius, float baseHeight, float neckRadius,
                   float neckHeight, float thickness, float rounded, float smoothJoin, float bump){
    return bottle_solid(p, baseRadius, baseHeight, neckRadius, neckHeight, rounded, smoothJoin, bump) + thickness;
}


// a bounding cylinder, centred on the shape and not on the origin
float bottleBound(vec3 p, float baseRadius, float baseHeight, float neckHeight,
                  float thickness, float rounded, float smoothJoin){
    float yTop = baseHeight + (4.0/3.0)*neckHeight + thickness + 0.1;
    float yBot = -(baseHeight + rounded + thickness + 0.1);
    float R    = baseRadius + thickness + 0.25*smoothJoin + 0.1;
    return cylinderSlab(p - vec3(0.0, 0.5*(yTop + yBot), 0.0), R, 0.5*(yTop - yBot));
}


// the bottle with a liquid in it, filled to `fill` of the base's height. Two
// regions from one call: the liquid is the cavity, cut off at the waterline.
void filledBottleDistance(vec3 p, float baseRadius, float baseHeight, float neckRadius, float neckHeight,
                          float thickness, float rounded, float smoothJoin, float bump, float fill,
                          out float glass, out float liquid){
    glass  = bottleDistance(p, baseRadius, baseHeight, neckRadius, neckHeight, thickness, rounded, smoothJoin, bump);
    liquid = max(bottleCavity(p, baseRadius, baseHeight, neckRadius, neckHeight, thickness, rounded, smoothJoin, bump),
                 p.y - baseHeight*fill);
}

float filledBottleBound(vec3 p, float baseRadius, float baseHeight, float neckHeight,
                        float thickness, float rounded, float smoothJoin){
    return bottleBound(p, baseRadius, baseHeight, neckHeight, thickness, rounded, smoothJoin);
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

const int ID_ROCK = 0;
const int ID_BLOCK = 1;
const int ID_NUGGET = 2;
const int ID_LAMP = 3;
const int ID_ROOM = 4;

const int N_OBJ = 5;
float gSDF[N_OBJ];

//--- rock --------------------------------------------------------------

const vec3 ROCK_P = vec3(-2.9, 2.0, 0.4);

float sdf_rock(vec3 p){
    vec3 q = p - ROCK_P;
    float d = ballDistance(q, 1.9);
    return opCarveFbm(q, d, detail, erosion, gain, blend, 0.0);
}

float bound_rock(vec3 p){
    vec3 q = p - ROCK_P;
    return ballDistance(q, 1.9);
}

Material material_rock(vec3 p, inout vec3 n){
    vec3 q = p - ROCK_P;
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = mix(/*ironCol*/vec3(0.31, 0.16, 0.1), /*stoneCol*/vec3(0.52, 0.47, 0.4), smoothstep(0.35, 0.7, fbm(6.0*q)));
    m.surface.roughness = sq(mix(0.75, 0.45, fbm(6.0*q)));
    m.surface.gloss     = 0.02;
    return m;
}

//--- block -------------------------------------------------------------

const vec3 BLOCK_P = vec3(1.4, 1.7, -0.6);

float sdf_block(vec3 p){
    vec3 q = p - BLOCK_P;
    float d = boxDistance(q, vec3(1.6));
    return opCarveFbm(q, d, detail, erosion, gain, blend, 17.0);
}

float bound_block(vec3 p){
    vec3 q = p - BLOCK_P;
    return boxDistance(q, vec3(1.6));
}

Material material_block(vec3 p, inout vec3 n){
    vec3 q = p - BLOCK_P;
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = mix(/*stoneCol*/vec3(0.52, 0.47, 0.4), vec3(0.72, 0.70, 0.66), fbm(5.0*q));
    m.surface.roughness = 0.25;
    m.surface.gloss     = 0.03;
    return m;
}

//--- nugget ------------------------------------------------------------

const vec3 NUGGET_P = vec3(4.0, 0.0, 2.4);

float sdf_nugget(vec3 p){
    vec3 q = p - NUGGET_P;
    float d = bottleDistance(q, 1.25, 1.5, 0.3, 1.0, 0.1, 0.1, 0.3, 1.0);
    return opCarveFbm(q, d, detail, erosion, gain, blend, 93.0);
}

float bound_nugget(vec3 p){
    vec3 q = p - NUGGET_P;
    return bottleBound(q, 1.25, 1.5, 1.0, 0.1, 0.1, 0.3);
}

Material material_nugget(vec3 p, inout vec3 n){
    vec3 q = p - NUGGET_P;
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = mix(/*copperCol*/vec3(0.62, 0.35, 0.18), vec3(0.75, 0.55, 0.35), fbm(8.0*q));
    m.surface.specular  = mix(/*copperCol*/vec3(0.62, 0.35, 0.18), vec3(0.75, 0.55, 0.35), fbm(8.0*q));
    m.surface.roughness = sq(mix(0.45, 0.2, fbm(8.0*q)));
    m.surface.gloss     = 1.0;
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
    gSDF[ID_ROCK] = sdf_rock(p);
    gSDF[ID_BLOCK] = sdf_block(p);
    gSDF[ID_NUGGET] = sdf_nugget(p);
    gSDF[ID_LAMP] = sdf_lamp(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_ROCK) return sdf_rock(p);
    if(id == ID_BLOCK) return sdf_block(p);
    if(id == ID_NUGGET) return sdf_nugget(p);
    if(id == ID_LAMP) return sdf_lamp(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_ROCK) return material_rock(p, n);
    if(id == ID_BLOCK) return material_block(p, n);
    if(id == ID_NUGGET) return material_nugget(p, n);
    if(id == ID_LAMP) return material_lamp(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_rock = bound_rock(p);
    d = min(d, (b_rock > BOUND_MARGIN) ? b_rock : sdf_rock(p));
    float b_block = bound_block(p);
    d = min(d, (b_block > BOUND_MARGIN) ? b_block : sdf_block(p));
    float b_nugget = bound_nugget(p);
    d = min(d, (b_nugget > BOUND_MARGIN) ? b_nugget : sdf_nugget(p));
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
