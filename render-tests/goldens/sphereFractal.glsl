//--- library: glsl/shapes/primitives/triangle.glsl ---
//----------------------------------------------------------------------------
// triangle: a prism with an equilateral triangle as its cross-section,
// `side` across and `thickness` deep along z. The shape of a glass prism for
// splitting light.
//----------------------------------------------------------------------------


// p is in the prism's own coordinates, with the origin at the centroid. The
// triangle is in the xy plane. 0.86602 = cos(30°).
float triangleDistance(vec3 p, float side, float thickness){
    vec3 q = abs(p);
    return max(q.z - thickness, max(q.x*0.86602 + p.y*0.5, -p.y) - side*0.5);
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

const int ID_SPHERE1 = 0;
const int ID_SPHERE2 = 1;
const int ID_SPHERE3 = 2;
const int ID_SPHERE4 = 3;
const int ID_WALLRED = 4;
const int ID_WALLGREEN = 5;
const int ID_WALLBLUE = 6;
const int ID_LIGHT = 7;
const int ID_ROOM = 8;

const int N_OBJ = 9;
float gSDF[N_OBJ];

//--- sphere1 -----------------------------------------------------------

const vec3 SPHERE1_P = vec3(0.94280904, 0.0, -0.33333333);

float sdf_sphere1(vec3 p){
    vec3 q = p - SPHERE1_P;
    return ballDistance(q, 0.8164966);
}

float trace_sphere1(Ray ray){
    return ballTrace(ray, SPHERE1_P, 0.8164966);
}

Material material_sphere1(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.8);
    m.surface.specular  = vec3(0.8);
    m.surface.roughness = 0.0;
    m.surface.gloss     = 1.0;
    return m;
}

//--- sphere2 -----------------------------------------------------------

const vec3 SPHERE2_P = vec3(-0.47140452, 0.8164966, -0.33333333);

float sdf_sphere2(vec3 p){
    vec3 q = p - SPHERE2_P;
    return ballDistance(q, 0.8164966);
}

float trace_sphere2(Ray ray){
    return ballTrace(ray, SPHERE2_P, 0.8164966);
}

Material material_sphere2(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.8);
    m.surface.specular  = vec3(0.8);
    m.surface.roughness = 0.0;
    m.surface.gloss     = 1.0;
    return m;
}

//--- sphere3 -----------------------------------------------------------

const vec3 SPHERE3_P = vec3(-0.47140452, -0.8164966, -0.33333333);

float sdf_sphere3(vec3 p){
    vec3 q = p - SPHERE3_P;
    return ballDistance(q, 0.8164966);
}

float trace_sphere3(Ray ray){
    return ballTrace(ray, SPHERE3_P, 0.8164966);
}

Material material_sphere3(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.8);
    m.surface.specular  = vec3(0.8);
    m.surface.roughness = 0.0;
    m.surface.gloss     = 1.0;
    return m;
}

//--- sphere4 -----------------------------------------------------------

const vec3 SPHERE4_P = vec3(0.0, 0.0, 1.0);

float sdf_sphere4(vec3 p){
    vec3 q = p - SPHERE4_P;
    return ballDistance(q, 0.8164966);
}

float trace_sphere4(Ray ray){
    return ballTrace(ray, SPHERE4_P, 0.8164966);
}

Material material_sphere4(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.8);
    m.surface.specular  = vec3(0.8);
    m.surface.roughness = 0.0;
    m.surface.gloss     = 1.0;
    return m;
}

//--- wallRed -----------------------------------------------------------

const vec3 WALLRED_P = vec3(0.58925565, -1.0206207, 0.41666667);

vec3 toLocal_wallRed(vec3 p){
    return (p - WALLRED_P)*rot3AxisAngle(normalize(vec3(-0.8660254, -0.5, 0.0)), 109.47122);
}

float sdf_wallRed(vec3 p){
    vec3 q = toLocal_wallRed(p);
    return triangleDistance(q, 3.265986324, 0.1);
}

Material material_wallRed(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.7, 0.2, 0.2);
    m.surface.emit      = (0.1*emission)*vec3(0.7, 0.2, 0.2);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.5;
    return m;
}

//--- wallGreen ---------------------------------------------------------

const vec3 WALLGREEN_P = vec3(0.58925565, 1.0206207, 0.41666667);

vec3 toLocal_wallGreen(vec3 p){
    return (p - WALLGREEN_P)*rot3AxisAngle(normalize(vec3(0.8660254, -0.5, 0.0)), 109.47122);
}

float sdf_wallGreen(vec3 p){
    vec3 q = toLocal_wallGreen(p);
    return triangleDistance(q, 3.265986324, 0.1);
}

Material material_wallGreen(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.2, 0.7, 0.2);
    m.surface.emit      = (0.1*emission)*vec3(0.2, 0.7, 0.2);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.5;
    return m;
}

//--- wallBlue ----------------------------------------------------------

const vec3 WALLBLUE_P = vec3(0.0, 0.0, -1.25);

vec3 toLocal_wallBlue(vec3 p){
    return (p - WALLBLUE_P)*rot3AxisAngle(normalize(vec3(0.0, 0.0, 1.0)), -90.0);
}

float sdf_wallBlue(vec3 p){
    vec3 q = toLocal_wallBlue(p);
    return triangleDistance(q, 3.265986324, 0.1);
}

Material material_wallBlue(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.2, 0.2, 0.7);
    m.surface.emit      = (0.1*emission)*vec3(0.2, 0.2, 0.7);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.5;
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-10.0, 5.0, -5.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 1.5);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 1.5);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 50.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(-5.75, 5.5, -5.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.25, 8.5, 15.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.25, 8.5, 15.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.25, 8.5, 15.0));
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
    gSDF[ID_SPHERE1] = sdf_sphere1(p);
    gSDF[ID_SPHERE2] = sdf_sphere2(p);
    gSDF[ID_SPHERE3] = sdf_sphere3(p);
    gSDF[ID_SPHERE4] = sdf_sphere4(p);
    gSDF[ID_WALLRED] = sdf_wallRed(p);
    gSDF[ID_WALLGREEN] = sdf_wallGreen(p);
    gSDF[ID_WALLBLUE] = sdf_wallBlue(p);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_SPHERE1) return sdf_sphere1(p);
    if(id == ID_SPHERE2) return sdf_sphere2(p);
    if(id == ID_SPHERE3) return sdf_sphere3(p);
    if(id == ID_SPHERE4) return sdf_sphere4(p);
    if(id == ID_WALLRED) return sdf_wallRed(p);
    if(id == ID_WALLGREEN) return sdf_wallGreen(p);
    if(id == ID_WALLBLUE) return sdf_wallBlue(p);
    if(id == ID_LIGHT) return sdf_light(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_SPHERE1) return material_sphere1(p, n);
    if(id == ID_SPHERE2) return material_sphere2(p, n);
    if(id == ID_SPHERE3) return material_sphere3(p, n);
    if(id == ID_SPHERE4) return material_sphere4(p, n);
    if(id == ID_WALLRED) return material_wallRed(p, n);
    if(id == ID_WALLGREEN) return material_wallGreen(p, n);
    if(id == ID_WALLBLUE) return material_wallBlue(p, n);
    if(id == ID_LIGHT) return material_light(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_wallRed(p));
    d = min(d, sdf_wallGreen(p));
    d = min(d, sdf_wallBlue(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_sphere1(ray));
    d = min(d, trace_sphere2(ray));
    d = min(d, trace_sphere3(ray));
    d = min(d, trace_sphere4(ray));
    d = min(d, trace_light(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LIGHT_P; r = 1.5;
}
