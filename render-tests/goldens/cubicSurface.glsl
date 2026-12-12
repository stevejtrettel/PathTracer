//--- library: glsl/shapes/primitives/line.glsl ---
//----------------------------------------------------------------------------
// line: an endless straight line thickened to `radius`.
//
// `point` is any point on the line and `dir` its direction. dir must have
// unit length; it is not normalized here, to save a square root at every
// march step.
//
// The line is unbounded and has no bound. Clip it, or use it inside something
// that is clipped.
//----------------------------------------------------------------------------


// p is in the line's own coordinates
float lineDistance(vec3 p, vec3 point, vec3 dir, float radius){
    vec3 d = p - point;
    return length(d - dot(d, dir)*dir) - radius;
}

//--- library: (the scene) cubicFigure ---
// what the data in scene3d.glsl is made of (that file declares this as its one assumption)
struct Line { vec3 point; vec3 dir; };

// Auto-generated cubic surface data (3D scene).
// Assumes: struct Line { vec3 point; vec3 dir; };

const float C[20] = float[20](
  0.00000000,
  -0.00000000,
  -22.59033526,
  9.55038426,
  22.59033526,
  -6.64154207,
  -36.20846137,
  45.06034515,
  -9.77803069,
  -1.54492667,
  -2.90884219,
  -8.85188378,
  5.05671272,
  4.72131797,
  15.37675180,
  -1.00000000,
  -13.83182514,
  1.00000000,
  0.00000000,
  0.00000000
);

const Line PAIR_LINES[15] = Line[15](
  Line(vec3(-0.22200667, 0.16547733, -0.66459422), vec3(0.35761336, -0.24884481, 0.90010496)),
  Line(vec3(-0.06368645, 0.10061345, -0.15870238), vec3(0.32222609, 0.29608952, 0.89916703)),
  Line(vec3(0.16834240, 1.66149503, 0.43826031), vec3(0.99995262, 0.00973379, 0.00009438)),
  Line(vec3(-0.39048088, 0.71440074, -0.87968795), vec3(0.20920202, -0.76552498, 0.60844558)),
  Line(vec3(-0.05686488, 1.47060935, -0.21353384), vec3(0.94928104, -0.28660778, 0.12931159)),
  Line(vec3(-3.16904340, -1.00867855, -1.50698045), vec3(-0.87178774, -0.39721548, -0.28671589)),
  Line(vec3(0.00024691, 0.00302516, 0.06782025), vec3(0.03910042, 0.98247944, -0.18222323)),
  Line(vec3(1.62877836, 0.09420336, 0.89529842), vec3(0.97039620, -0.23126281, 0.06963278)),
  Line(vec3(0.00600502, 0.03326661, 0.09767457), vec3(0.20226364, 0.95862598, 0.20031386)),
  Line(vec3(0.33741080, 0.53217906, 0.67065203), vec3(-0.24556495, 0.70136767, -0.66916459)),
  Line(vec3(-0.39319275, -0.13638928, 0.06292972), vec3(0.97902781, 0.19977640, 0.03992416)),
  Line(vec3(0.42802034, 0.68694405, 0.72056450), vec3(-0.01283781, 0.96062176, -0.27756265)),
  Line(vec3(-0.20046574, 0.09088177, -0.59501567), vec3(0.22457840, 0.93189702, 0.28483767)),
  Line(vec3(-0.13764955, 0.05554669, -0.31130124), vec3(-0.85060782, 0.00490164, -0.52577781)),
  Line(vec3(-0.18078446, 0.28395575, -0.57500970), vec3(-0.26371516, -0.77725646, -0.57125013))
);

const Line CONIC_LINES[6] = Line[6](
  Line(vec3(-0.07890923, 0.06590316, -0.30442113), vec3(-0.91741122, -0.36222414, -0.16477358)),
  Line(vec3(-0.44872276, 0.32323743, -1.23523362), vec3(0.35145449, 0.03846388, 0.93541449)),
  Line(vec3(-0.06359645, 0.10069616, -0.15845121), vec3(0.31914473, -0.50531255, 0.80175175)),
  Line(vec3(1.11371138, 1.67069739, 0.43834953), vec3(0.84385655, 0.13401118, 0.51956436)),
  Line(vec3(-0.13564562, -0.21810823, -0.13852211), vec3(-0.28823097, -0.54857187, -0.78485146)),
  Line(vec3(-0.97513880, 1.74785504, -0.33862158), vec3(0.85900843, -0.11696916, 0.49842023))
);

const Line EXCEPTIONAL_LINES[6] = Line[6](
  Line(vec3(-1.15364329, 0.81375551, -3.00950319), vec3(-0.33150350, -0.22508644, -0.91621041)),
  Line(vec3(-1.96818553, -0.46152780, -1.11203910), vec3(0.84282719, 0.16426478, 0.51250308)),
  Line(vec3(0.36962638, 0.44016683, 0.75843956), vec3(-0.85439117, -0.37808914, -0.35646083)),
  Line(vec3(-0.65816001, -1.80833877, -1.17551924), vec3(-0.24712570, -0.87867139, -0.40849171)),
  Line(vec3(-0.15960947, 0.34636547, -0.52914120), vec3(-0.86223820, 0.14878181, -0.48415831)),
  Line(vec3(0.08428510, 1.42799319, -0.19430630), vec3(-0.16336010, -0.98276534, -0.08652028))
);

//----------------------------------------------------------------------------
// cubicFigure: a cubic surface, its 27 lines in their three classes, and the
// ring where the surface leaves the ball it is cut to. Five regions from one
// call: every piece needs the same value and gradient of the cubic at the
// same point, so they are worked out once.
//
// The coefficients C[] and the lines come from scene3d.glsl, which is pasted
// in before this file.
//----------------------------------------------------------------------------


//the cubic and its gradient, written out
float cubicF(vec3 p){
    float x = p.x, y = p.y, z = p.z;
    float x2 = x*x, y2 = y*y, z2 = z*z;

    return C[0]*x2*x   + C[1]*x2*y   + C[2]*x2*z   + C[3]*x2
         + C[4]*x*y2   + C[5]*x*y*z  + C[6]*x*y    + C[7]*x*z2
         + C[8]*x*z    + C[9]*x
         + C[10]*y2*y  + C[11]*y2*z  + C[12]*y2    + C[13]*y*z2
         + C[14]*y*z   + C[15]*y
         + C[16]*z2*z  + C[17]*z2    + C[18]*z     + C[19];
}

vec3 cubicGrad(vec3 p){
    float x = p.x, y = p.y, z = p.z;
    float x2 = x*x, y2 = y*y, z2 = z*z;

    float dx = 3.0*C[0]*x2   + 2.0*C[1]*x*y   + 2.0*C[2]*x*z + 2.0*C[3]*x
             +     C[4]*y2   +     C[5]*y*z   +     C[6]*y   +     C[7]*z2
             +     C[8]*z    +     C[9];

    float dy =     C[1]*x2   + 2.0*C[4]*x*y   +     C[5]*x*z +     C[6]*x
             + 3.0*C[10]*y2  + 2.0*C[11]*y*z  + 2.0*C[12]*y  +     C[13]*z2
             +     C[14]*z   +     C[15];

    float dz =     C[2]*x2   +     C[5]*x*y   + 2.0*C[7]*x*z +     C[8]*x
             +     C[11]*y2  + 2.0*C[13]*y*z  +     C[14]*y
             + 3.0*C[16]*z2  + 2.0*C[17]*z    +     C[18];

    return vec3(dx, dy, dz);
}

//nearest of a line class, already tubed (lineDistance is primitives/line.glsl)
float cubicPairDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){ d = min(d, lineDistance(p, PAIR_LINES[i].point, PAIR_LINES[i].dir, r)); }
    return d;
}
float cubicConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){ d = min(d, lineDistance(p, CONIC_LINES[i].point, CONIC_LINES[i].dir, r)); }
    return d;
}
float cubicExceptionalDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){ d = min(d, lineDistance(p, EXCEPTIONAL_LINES[i].point, EXCEPTIONAL_LINES[i].dir, r)); }
    return d;
}


const float CUBIC_BALL   = 2.0;    //the sphere the whole figure is cut to
const float CUBIC_ZOOM   = 1.0;    //the surface's internal scale
const float CUBIC_BLEND  = 0.05;   //how softly the surface meets the cut


// p is in the figure's own coordinates, with the origin at the centre of the ball
void cubicFigureDistance(vec3 p, float shellDepth, float lineRadius, float ringRadius,
                         out float surface, out float pairs, out float conics,
                         out float exceptional, out float ring){
    float ball = length(p) - CUBIC_BALL;
    vec3  s    = CUBIC_ZOOM*p;
    float val  = cubicF(s);
    vec3  grad = cubicGrad(s)*CUBIC_ZOOM;

    //the surface: a first-order distance estimate to {cubic = 0},
    //thickened into a shell, then cut to the ball
    float de = val/(length(grad) + 0.001);
    surface  = smax(abs(de + shellDepth) - shellDepth, ball, CUBIC_BLEND);

    //the 27 lines, by class, each cut to the same ball
    pairs       = max(cubicPairDist(p, lineRadius), ball);
    conics      = max(cubicConicDist(p, lineRadius), ball);
    exceptional = max(cubicExceptionalDist(p, lineRadius), ball);

    //the ring where the surface leaves the ball: a tube around the
    //curve {cubic = 0} ∩ {ball = 0}. The sphere's gradient is just
    //its radial direction (ops/curve.glsl).
    ring = opCurveTube(val, grad, ball, normalize(p), ringRadius);
}


// everything is cut to the radius-2 ball except the ring, which straddles it.
// 2.5 clears the tube with room to spare.
float cubicFigureBound(vec3 p){
    return length(p) - 2.5;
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

const int ID_CUBIC_SURFACE = 0;
const int ID_CUBIC_PAIRS = 1;
const int ID_CUBIC_CONICS = 2;
const int ID_CUBIC_EXCEPTIONAL = 3;
const int ID_CUBIC_RING = 4;
const int ID_KEY = 5;
const int ID_ROOM = 6;

const int N_OBJ = 7;
float gSDF[N_OBJ];

//--- cubic -------------------------------------------------------------

void sdf_cubic(vec3 p, out float cubic_surface, out float cubic_pairs, out float cubic_conics, out float cubic_exceptional, out float cubic_ring){
    vec3 q = p;
    cubicFigureDistance(q, shellDepth, lineRadius, ringRadius, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
}

float sdf_cubic_surface(vec3 p){
    float cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring;
    sdf_cubic(p, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
    return cubic_surface;
}

float sdf_cubic_pairs(vec3 p){
    float cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring;
    sdf_cubic(p, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
    return cubic_pairs;
}

float sdf_cubic_conics(vec3 p){
    float cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring;
    sdf_cubic(p, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
    return cubic_conics;
}

float sdf_cubic_exceptional(vec3 p){
    float cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring;
    sdf_cubic(p, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
    return cubic_exceptional;
}

float sdf_cubic_ring(vec3 p){
    float cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring;
    sdf_cubic(p, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
    return cubic_ring;
}

float bound_cubic(vec3 p){
    vec3 q = p;
    return cubicFigureBound(q);
}

Material material_cubic_surface(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = vec3(0.5, 0.3, 0.1);
    return m;
}

Material material_cubic_pairs(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.55);
    m.surface.specular  = vec3(0.55);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.8;
    return m;
}

Material material_cubic_conics(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.2, 0.45, 0.9);
    m.surface.specular  = vec3(0.2, 0.45, 0.9);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.8;
    return m;
}

Material material_cubic_exceptional(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.9, 0.25, 0.2);
    m.surface.specular  = vec3(0.9, 0.25, 0.2);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.8;
    return m;
}

Material material_cubic_ring(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.1);
    m.surface.specular  = vec3(0.1);
    m.surface.roughness = 0.04;
    m.surface.gloss     = 0.6;
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(-12.0, 8.0, 2.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 1.5);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 1.5);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 60.0*vec3(1.0);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(-5.75, 5.75, -3.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.25, 8.25, 17.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.25, 8.25, 17.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.25, 8.25, 17.0));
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
    sdf_cubic(p, gSDF[ID_CUBIC_SURFACE], gSDF[ID_CUBIC_PAIRS], gSDF[ID_CUBIC_CONICS], gSDF[ID_CUBIC_EXCEPTIONAL], gSDF[ID_CUBIC_RING]);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_CUBIC_SURFACE) return sdf_cubic_surface(p);
    if(id == ID_CUBIC_PAIRS) return sdf_cubic_pairs(p);
    if(id == ID_CUBIC_CONICS) return sdf_cubic_conics(p);
    if(id == ID_CUBIC_EXCEPTIONAL) return sdf_cubic_exceptional(p);
    if(id == ID_CUBIC_RING) return sdf_cubic_ring(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_CUBIC_SURFACE) return material_cubic_surface(p, n);
    if(id == ID_CUBIC_PAIRS) return material_cubic_pairs(p, n);
    if(id == ID_CUBIC_CONICS) return material_cubic_conics(p, n);
    if(id == ID_CUBIC_EXCEPTIONAL) return material_cubic_exceptional(p, n);
    if(id == ID_CUBIC_RING) return material_cubic_ring(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_cubic = bound_cubic(p);
    if(b_cubic > BOUND_MARGIN){ d = min(d, b_cubic); }
    else{
        float cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring;
        sdf_cubic(p, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
        d = min(d, min(min(min(min(cubic_surface, cubic_pairs), cubic_conics), cubic_exceptional), cubic_ring));
    }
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
    c = KEY_P; r = 1.5;
}
