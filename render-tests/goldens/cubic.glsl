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

//--- library: (the scene) cubicFigure, blowUpDiagram ---
// what the data in scene3d.glsl and scene2d.glsl is made of (those files declare these as their assumptions)
struct Line     { vec3 point; vec3 dir; };
struct Line2D   { vec2 point; vec2 dir; };
struct Conic2D  { float c0, c1, c2, c3, c4, c5; };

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

// Auto-generated blowup diagram data (2D scene).
// Assumes: struct Line2D { vec2 point; vec2 dir; };
// Assumes: struct Conic2D { float a, b, c, d, e, f; };
//   represents a*x^2 + b*xy + c*x + d*y^2 + e*y + f = 0

const vec2 POINTS[6] = vec2[6](
  vec2(-0.69999999, -0.50000000),
  vec2(0.35566583, 0.08955224),
  vec2(0.20000000, 0.89999998),
  vec2(-0.69644332, 0.02442334),
  vec2(0.28287840, -0.76255089),
  vec2(-0.89999998, 0.10000000)
);

const Line2D PLANE_LINES[15] = Line2D[15](
  Line2D(vec2(-0.69999999, -0.50000000), vec2(0.87307681, 0.48758270)),
  Line2D(vec2(-0.69999999, -0.50000000), vec2(0.54075759, 0.84117847)),
  Line2D(vec2(-0.69999999, -0.50000000), vec2(0.00678190, 0.99997700)),
  Line2D(vec2(-0.69999999, -0.50000000), vec2(0.96612473, -0.25807558)),
  Line2D(vec2(-0.69999999, -0.50000000), vec2(-0.31622775, 0.94868330)),
  Line2D(vec2(0.35566583, 0.08955224), vec2(-0.18862595, 0.98204901)),
  Line2D(vec2(0.35566583, 0.08955224), vec2(-0.99808949, -0.06178491)),
  Line2D(vec2(0.35566583, 0.08955224), vec2(-0.08511097, -0.99637148)),
  Line2D(vec2(0.35566583, 0.08955224), vec2(-0.99996539, 0.00832021)),
  Line2D(vec2(0.20000000, 0.89999998), vec2(-0.71538382, -0.69873170)),
  Line2D(vec2(0.20000000, 0.89999998), vec2(0.04978832, -0.99875979)),
  Line2D(vec2(0.20000000, 0.89999998), vec2(-0.80873609, -0.58817169)),
  Line2D(vec2(-0.69644332, 0.02442334), vec2(0.77950144, -0.62640043)),
  Line2D(vec2(-0.69644332, 0.02442334), vec2(-0.93747050, 0.34806473)),
  Line2D(vec2(0.28287840, -0.76255089), vec2(-0.80799602, 0.58918795))
);

const Conic2D PLANE_CONICS[6] = Conic2D[6](
  Conic2D(-4.05495405, -12.39428616, -0.98176360, -1.36032701, 2.99043012, 1.00000000),
  Conic2D(2.42081380, 1.97098136, 3.07525420, -2.67358398, 0.10993669, 1.00000000),
  Conic2D(246.22955322, -267.97973633, 151.82333374, -1203.99597168, -758.83148193, 1.00000000),
  Conic2D(-3.16287756, -0.98534220, -1.62567866, -0.64199936, 0.16559105, 1.00000000),
  Conic2D(-1.79446745, -13.80975819, 0.32837322, 8.24482441, -5.76271915, 1.00000000),
  Conic2D(-4.00074482, 0.24726184, -1.36191034, -0.59938115, -0.14066280, 1.00000000)
);

//----------------------------------------------------------------------------
// The two halves of the piece, each several regions from one call:
//
//   cubicFigure     the cubic surface, its 27 lines in three classes, and
//                   the ring where it leaves the ball it is cut to
//   blowUpDiagram   the plane picture those lines come from, on a glass
//                   plate: six points, 15 lines, 6 conics
//
// The coefficients, lines, points and conics come from scene3d.glsl and
// scene2d.glsl, which are pasted in before this file.
//----------------------------------------------------------------------------


//--- the surface half -------------------------------------------------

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


const float CUBIC_BALL  = 2.0;
const float CUBIC_ZOOM  = 1.0;
const float CUBIC_SHELL = 0.01;   //inward shell depth
const float CUBIC_BLEND = 0.05;
const float CUBIC_LINE  = 0.02;
const float CUBIC_RING  = 0.05;


// p is in the figure's own coordinates, with the origin at the centre of the ball
void cubicFigureDistance(vec3 p, out float surface, out float pairs, out float conics,
                         out float exceptional, out float ring){
    float ball = length(p) - CUBIC_BALL;
    vec3  s    = CUBIC_ZOOM*p;
    float val  = cubicF(s);
    vec3  grad = cubicGrad(s)*CUBIC_ZOOM;

    float de = val/(length(grad) + 0.001);
    surface  = smax(abs(de + CUBIC_SHELL) - CUBIC_SHELL, ball, CUBIC_BLEND);

    pairs       = max(cubicPairDist(p, CUBIC_LINE), ball);
    conics      = max(cubicConicDist(p, CUBIC_LINE), ball);
    exceptional = max(cubicExceptionalDist(p, CUBIC_LINE), ball);

    ring = opCurveTube(val, grad, ball, normalize(p), CUBIC_RING);
}


// a ball about the centre. 2.6 clears the ring, which straddles the radius-2 ball.
float cubicFigureBound(vec3 p){
    return length(p) - 2.6;
}


//--- the plate half ---------------------------------------------------

float plateConicVal(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return c.c0*x*x + c.c1*x*z + c.c2*x + c.c3*z*z + c.c4*z + c.c5;
}
//no y dependence, so the y component of the gradient is 0 — which makes
//opCurveTube's projection a no-op and reduces it to the original's
//sqrt(dConic^2 + y^2)
vec3 plateConicGrad(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return vec3(2.0*c.c0*x + c.c1*z + c.c2, 0.0, c.c1*x + 2.0*c.c3*z + c.c4);
}

float plateRegion(vec3 p, float halfWidth){
    vec2 d = abs(p.xz) - vec2(halfWidth);
    return max(d.x, d.y);
}

//the plate's 15 lines lie flat in y = 0, so an ordinary 3D line does the job
float plateLineDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){
        Line2D l = PLANE_LINES[i];
        d = min(d, lineDistance(p, vec3(l.point.x, 0.0, l.point.y),
                                   vec3(l.dir.x,   0.0, l.dir.y), r));
    }
    return d;
}

//each conic as a tube around {Q = 0} intersect {y = 0}
float plateConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        Conic2D c = PLANE_CONICS[i];
        d = min(d, opCurveTube(plateConicVal(p.xz, c), plateConicGrad(p.xz, c),
                               p.y, vec3(0.0, 1.0, 0.0), r));
    }
    return d;
}

//cylinderDistance adds its fillet to the HEIGHT (primitives/cylinder.glsl),
//so the height argument is the true half-height minus the rounding
float plateCheckerDist(vec3 p, float r, float halfH, float rnd, float yOff){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        vec3 c = p - vec3(POINTS[i].x, yOff, POINTS[i].y);
        d = min(d, cylinderDistance(c, r, halfH - rnd, rnd));
    }
    return d;
}


const float PLATE_HALF  = 1.2;
const float PLATE_THICK = 0.05;
const float PLATE_ROUND = 0.02;
const float PLATE_TOP   = 0.05;
const float PLATE_CURVE = 0.02;
const float CHECK_R     = 0.06;
const float CHECK_HALF  = 0.02;
const float CHECK_ROUND = 0.008;
const float CHECK_Y     = 0.07;


// p is in the plate's own coordinates, with the origin at its centre
void blowUpDiagramDistance(vec3 p, out float plate, out float checkers, out float lines, out float conics){
    float region = plateRegion(p, PLATE_HALF);

    //the old Box subtracted its rounding from the distance, so the
    //fillet INFLATES the extents
    plate = boxDistance(p, vec3(PLATE_HALF, PLATE_THICK, PLATE_HALF)) - PLATE_ROUND;

    checkers = plateCheckerDist(p, CHECK_R, CHECK_HALF, CHECK_ROUND, CHECK_Y);

    vec3 top = p - vec3(0.0, PLATE_TOP, 0.0);
    lines  = max(plateLineDist(top,  PLATE_CURVE), region);
    conics = max(plateConicDist(top, PLATE_CURVE), region);
}


// a box over the slab, the curves on its face and the checkers standing above it
float blowUpDiagramBound(vec3 p){
    return boxDistance(p, vec3(1.2, 0.15, 1.2));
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
const int ID_DIAGRAM_PLATE = 5;
const int ID_DIAGRAM_CHECKERS = 6;
const int ID_DIAGRAM_LINES = 7;
const int ID_DIAGRAM_CONICS = 8;
const int ID_KEY = 9;
const int ID_ROOM = 10;

const int N_OBJ = 11;
float gSDF[N_OBJ];

//--- cubic -------------------------------------------------------------

const vec3 CUBIC_P = vec3(3.5, 0.0, 0.0);

vec3 toLocal_cubic(vec3 p){
    return (p - CUBIC_P)*rot3AxisAngle(normalize(vec3(0.0, 1.0, 0.0)), 360.0*rotation);
}

void sdf_cubic(vec3 p, out float cubic_surface, out float cubic_pairs, out float cubic_conics, out float cubic_exceptional, out float cubic_ring){
    vec3 q = toLocal_cubic(p);
    cubicFigureDistance(q, cubic_surface, cubic_pairs, cubic_conics, cubic_exceptional, cubic_ring);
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
    vec3 q = toLocal_cubic(p);
    return cubicFigureBound(q);
}

Material material_cubic_surface(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = vec3(0.6, 0.1, 0.4);
    return m;
}

Material material_cubic_pairs(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.4);
    m.surface.specular  = vec3(0.4);
    m.surface.roughness = 0.16;
    m.surface.gloss     = 0.3;
    return m;
}

Material material_cubic_conics(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.1, 0.2, 0.7);
    m.surface.specular  = vec3(0.1, 0.2, 0.7);
    m.surface.roughness = 0.16;
    m.surface.gloss     = 0.3;
    return m;
}

Material material_cubic_exceptional(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.7, 0.1, 0.1);
    m.surface.specular  = vec3(0.7, 0.1, 0.1);
    m.surface.roughness = 0.16;
    m.surface.gloss     = 0.3;
    return m;
}

Material material_cubic_ring(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.1);
    m.surface.specular  = vec3(0.1);
    m.surface.roughness = 0.16;
    m.surface.gloss     = 0.3;
    return m;
}

//--- diagram -----------------------------------------------------------

const vec3 DIAGRAM_P = vec3(-1.0, -2.4, 0.0);

void sdf_diagram(vec3 p, out float diagram_plate, out float diagram_checkers, out float diagram_lines, out float diagram_conics){
    vec3 q = p - DIAGRAM_P;
    blowUpDiagramDistance(q, diagram_plate, diagram_checkers, diagram_lines, diagram_conics);
}

float sdf_diagram_plate(vec3 p){
    float diagram_plate, diagram_checkers, diagram_lines, diagram_conics;
    sdf_diagram(p, diagram_plate, diagram_checkers, diagram_lines, diagram_conics);
    return diagram_plate;
}

float sdf_diagram_checkers(vec3 p){
    float diagram_plate, diagram_checkers, diagram_lines, diagram_conics;
    sdf_diagram(p, diagram_plate, diagram_checkers, diagram_lines, diagram_conics);
    return diagram_checkers;
}

float sdf_diagram_lines(vec3 p){
    float diagram_plate, diagram_checkers, diagram_lines, diagram_conics;
    sdf_diagram(p, diagram_plate, diagram_checkers, diagram_lines, diagram_conics);
    return diagram_lines;
}

float sdf_diagram_conics(vec3 p){
    float diagram_plate, diagram_checkers, diagram_lines, diagram_conics;
    sdf_diagram(p, diagram_plate, diagram_checkers, diagram_lines, diagram_conics);
    return diagram_conics;
}

float bound_diagram(vec3 p){
    vec3 q = p - DIAGRAM_P;
    return blowUpDiagramBound(q);
}

Material material_diagram_plate(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = vec3(0.3, 0.05, 0.2);
    return m;
}

Material material_diagram_checkers(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.7, 0.1, 0.1);
    m.surface.specular  = vec3(0.7, 0.1, 0.1);
    m.surface.roughness = 0.16;
    m.surface.gloss     = 0.3;
    return m;
}

Material material_diagram_lines(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.4);
    m.surface.specular  = vec3(0.4);
    m.surface.roughness = 0.16;
    m.surface.gloss     = 0.3;
    return m;
}

Material material_diagram_conics(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.1, 0.2, 0.7);
    m.surface.specular  = vec3(0.1, 0.2, 0.7);
    m.surface.roughness = 0.16;
    m.surface.gloss     = 0.3;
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
    sdf_cubic(p, gSDF[ID_CUBIC_SURFACE], gSDF[ID_CUBIC_PAIRS], gSDF[ID_CUBIC_CONICS], gSDF[ID_CUBIC_EXCEPTIONAL], gSDF[ID_CUBIC_RING]);
    sdf_diagram(p, gSDF[ID_DIAGRAM_PLATE], gSDF[ID_DIAGRAM_CHECKERS], gSDF[ID_DIAGRAM_LINES], gSDF[ID_DIAGRAM_CONICS]);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_CUBIC_SURFACE) return sdf_cubic_surface(p);
    if(id == ID_CUBIC_PAIRS) return sdf_cubic_pairs(p);
    if(id == ID_CUBIC_CONICS) return sdf_cubic_conics(p);
    if(id == ID_CUBIC_EXCEPTIONAL) return sdf_cubic_exceptional(p);
    if(id == ID_CUBIC_RING) return sdf_cubic_ring(p);
    if(id == ID_DIAGRAM_PLATE) return sdf_diagram_plate(p);
    if(id == ID_DIAGRAM_CHECKERS) return sdf_diagram_checkers(p);
    if(id == ID_DIAGRAM_LINES) return sdf_diagram_lines(p);
    if(id == ID_DIAGRAM_CONICS) return sdf_diagram_conics(p);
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
    if(id == ID_DIAGRAM_PLATE) return material_diagram_plate(p, n);
    if(id == ID_DIAGRAM_CHECKERS) return material_diagram_checkers(p, n);
    if(id == ID_DIAGRAM_LINES) return material_diagram_lines(p, n);
    if(id == ID_DIAGRAM_CONICS) return material_diagram_conics(p, n);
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
    float b_diagram = bound_diagram(p);
    if(b_diagram > BOUND_MARGIN){ d = min(d, b_diagram); }
    else{
        float diagram_plate, diagram_checkers, diagram_lines, diagram_conics;
        sdf_diagram(p, diagram_plate, diagram_checkers, diagram_lines, diagram_conics);
        d = min(d, min(min(min(diagram_plate, diagram_checkers), diagram_lines), diagram_conics));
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
