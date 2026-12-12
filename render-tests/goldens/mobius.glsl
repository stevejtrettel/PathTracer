//--- library: glsl/shapes/models/mobiusBand.glsl ---
//----------------------------------------------------------------------------
// mobiusBand: a perforated Möbius strip with a separate raised border rail.
//
// Two regions from one call: `band` is the twisted strip (with square windows
// bored through it) and `border` is the outer rim running along its edge.
// Setting `offset = 1` rotates the cross-section 90° and shifts the windows
// by half a cell so two strips interlock cleanly.
//----------------------------------------------------------------------------


float mobiusBand_box2(vec2 p, vec2 b, float r){
    vec2 d = abs(p) - b + r;
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - r;
}


void mobiusBandDistance(vec3 p, float radius, float width, float thickness, float twists, int offset,
                        out float band, out float border){
    //evaluated at 0.5*p so the major radius is 2*radius and the step is halved
    //for the twisted metric
    vec3  rP  = 0.5*p;
    vec2  dim = vec2(width, thickness);
    bool  off = (offset != 0);

    //disc coordinates around the major circle
    vec2 tc = vec2(length(rP.xz) - radius, rP.y);

    //periodic angular cells for the square cutouts
    const float aN = 25.0;
    vec3 q2 = rP;
    if(off){ q2.xz *= rot2(PI/aN); }
    float a  = mod(atan(q2.z, q2.x), 2.0*PI);
    float na = (floor(a*aN/(2.0*PI)) + 0.5)/aN;

    q2.xz *= rot2(-na*2.0*PI);
    q2.x  -= radius;
    q2.xy *= rot2(a*twists*0.5);

    vec2  holeInput = off ? q2.yz : q2.xz;
    float hole      = mobiusBand_box2(holeInput, vec2(radius*2.0*PI/aN*0.5*0.65), 0.05);

    //the central strip, slightly tapered toward the middle, with windows bored out
    tc *= rot2(a*twists*0.5);
    float taperInput = off ? tc.y : tc.x;
    float taper      = smoothstep(0.0, 1.0, abs(taperInput)/dim.x)*0.5 + 0.5;
    vec2  torInput   = off ? dim.yx : dim;
    float tor        = mobiusBand_box2(tc, torInput*vec2(1.0, taper), 0.01);
    tor = smax(tor, -hole, 0.01);

    //the outer rim running along the strip's edge
    if(off){ tc.y = abs(tc.y) - dim.x - dim.y; }
    else   { tc.x = abs(tc.x) - dim.x - dim.y; }
    vec2  bandsInput = off ? vec2(1.5, 1.0) : vec2(1.0, 1.5);
    float rim        = mobiusBand_box2(tc, bandsInput*dim.y, 0.01);

    band   = tor;
    border = rim;
}


float mobiusBandBound(vec3 p, float radius, float width, float thickness){
    float R = 2.0*(radius + width + 2.0*thickness) + 0.5;
    return length(p) - R;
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

const int ID_MOBIUS1_BAND = 0;
const int ID_MOBIUS1_BORDER = 1;
const int ID_MOBIUS2_BAND = 2;
const int ID_MOBIUS2_BORDER = 3;
const int ID_LIGHT = 4;
const int ID_ROOM = 5;

const int N_OBJ = 6;
float gSDF[N_OBJ];

//--- mobius1 -----------------------------------------------------------

const vec3 MOBIUS1_P = vec3(-5.0, 1.5, -2.0);

void sdf_mobius1(vec3 p, out float mobius1_band, out float mobius1_border){
    vec3 q = p - MOBIUS1_P;
    mobiusBandDistance(q, 1.0, 0.4, 0.04, 1.0, 0, mobius1_band, mobius1_border);
}

float sdf_mobius1_band(vec3 p){
    float mobius1_band, mobius1_border;
    sdf_mobius1(p, mobius1_band, mobius1_border);
    return mobius1_band;
}

float sdf_mobius1_border(vec3 p){
    float mobius1_band, mobius1_border;
    sdf_mobius1(p, mobius1_band, mobius1_border);
    return mobius1_border;
}

float bound_mobius1(vec3 p){
    vec3 q = p - MOBIUS1_P;
    return mobiusBandBound(q, 1.0, 0.4, 0.04);
}

Material material_mobius1_band(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //subsurface
    m.surf.roughness        = 0.49;
    m.surf.transmit         = 1.0;
    m.interior.ior          = 1.5;
    m.interior.absorb       = vec3(7.5, 24.970588, 22.235294);
    m.interior.meanFreePath = sssMeanFreePath;
    m.interior.scatter      = sssScatter;
    return m;
}

Material material_mobius1_border(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //subsurface
    m.surf.roughness        = 0.09;
    m.surf.transmit         = 1.0;
    m.interior.ior          = 1.5;
    m.interior.absorb       = vec3(2.5, 6.9313725, 7.382353);
    m.interior.meanFreePath = 0.05;
    m.interior.scatter      = 0.16;
    return m;
}

//--- mobius2 -----------------------------------------------------------

const vec3 MOBIUS2_P = vec3(-5.0, 1.5, -2.0);

void sdf_mobius2(vec3 p, out float mobius2_band, out float mobius2_border){
    vec3 q = p - MOBIUS2_P;
    mobiusBandDistance(q, 1.0, 0.4, 0.04, 1.0, 1, mobius2_band, mobius2_border);
}

float sdf_mobius2_band(vec3 p){
    float mobius2_band, mobius2_border;
    sdf_mobius2(p, mobius2_band, mobius2_border);
    return mobius2_band;
}

float sdf_mobius2_border(vec3 p){
    float mobius2_band, mobius2_border;
    sdf_mobius2(p, mobius2_band, mobius2_border);
    return mobius2_border;
}

float bound_mobius2(vec3 p){
    vec3 q = p - MOBIUS2_P;
    return mobiusBandBound(q, 1.0, 0.4, 0.04);
}

Material material_mobius2_band(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //subsurface
    m.surf.roughness        = 0.49;
    m.surf.transmit         = 1.0;
    m.interior.ior          = 1.5;
    m.interior.absorb       = vec3(20.0, 12.0, 6.0);
    m.interior.meanFreePath = sssMeanFreePath;
    m.interior.scatter      = sssScatter;
    return m;
}

Material material_mobius2_border(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //subsurface
    m.surf.roughness        = 0.09;
    m.surf.transmit         = 1.0;
    m.interior.ior          = 1.5;
    m.interior.absorb       = vec3(0.5, 0.3, 0.15);
    m.interior.meanFreePath = 0.1;
    m.interior.scatter      = 0.36;
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-7.0, 8.0, 2.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return sphereDistance(q, 1.0);
}

float trace_light(Ray ray){
    return sphereTrace(ray, LIGHT_P, 1.0);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surf.emit = 100.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(-5.75, 6.5, -5.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.25, 7.5, 15.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.25, 7.5, 15.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.25, 7.5, 15.0));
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
    sdf_mobius1(p, gSDF[ID_MOBIUS1_BAND], gSDF[ID_MOBIUS1_BORDER]);
    sdf_mobius2(p, gSDF[ID_MOBIUS2_BAND], gSDF[ID_MOBIUS2_BORDER]);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_MOBIUS1_BAND) return sdf_mobius1_band(p);
    if(id == ID_MOBIUS1_BORDER) return sdf_mobius1_border(p);
    if(id == ID_MOBIUS2_BAND) return sdf_mobius2_band(p);
    if(id == ID_MOBIUS2_BORDER) return sdf_mobius2_border(p);
    if(id == ID_LIGHT) return sdf_light(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_MOBIUS1_BAND) return material_mobius1_band(p, n);
    if(id == ID_MOBIUS1_BORDER) return material_mobius1_border(p, n);
    if(id == ID_MOBIUS2_BAND) return material_mobius2_band(p, n);
    if(id == ID_MOBIUS2_BORDER) return material_mobius2_border(p, n);
    if(id == ID_LIGHT) return material_light(p, n);
    return material_room(p, n);
}

bool insideOf(int id, vec3 p){
    if(id == ID_MOBIUS1_BAND) return sdf_mobius1_band(p) < 0.0;
    if(id == ID_MOBIUS1_BORDER) return sdf_mobius1_border(p) < 0.0;
    if(id == ID_MOBIUS2_BAND) return sdf_mobius2_band(p) < 0.0;
    if(id == ID_MOBIUS2_BORDER) return sdf_mobius2_border(p) < 0.0;
    if(id == ID_LIGHT) return sdf_light(p) < 0.0;
    if(id == ID_ROOM) return sdf_room(p) < 0.0;
    return false;
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_mobius1 = bound_mobius1(p);
    if(b_mobius1 > BOUND_MARGIN){ d = min(d, b_mobius1); }
    else{
        float mobius1_band, mobius1_border;
        sdf_mobius1(p, mobius1_band, mobius1_border);
        d = min(d, min(mobius1_band, mobius1_border));
    }
    float b_mobius2 = bound_mobius2(p);
    if(b_mobius2 > BOUND_MARGIN){ d = min(d, b_mobius2); }
    else{
        float mobius2_band, mobius2_border;
        sdf_mobius2(p, mobius2_band, mobius2_border);
        d = min(d, min(mobius2_band, mobius2_border));
    }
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
    c = LIGHT_P; r = 1.0;
}
