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

//--- library: (the scene) blowUpDiagram ---
// what the data in scene2d.glsl is made of (that file declares these as its assumptions)
struct Line2D  { vec2 point; vec2 dir; };
struct Conic2D { float c0, c1, c2, c3, c4, c5; };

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
// blowUpDiagram: a glass plate carrying the plane picture behind the 27
// lines: six points as checkers, the 15 lines through pairs of them, and the
// 6 conics through five of the six. Four regions from one call.
//
// The points, lines and conics come from scene2d.glsl, which is pasted in
// before this file.
//----------------------------------------------------------------------------


//the conic Q(x,z), and its gradient lifted to 3D. Q does not involve y, so
//the y component of the gradient is 0 — which is exactly what makes
//opCurveTube's projection step a no-op here and the maths reduce to the
//original's sqrt(dConic^2 + y^2).
float plateConicVal(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return c.c0*x*x + c.c1*x*z + c.c2*x + c.c3*z*z + c.c4*z + c.c5;
}
vec3 plateConicGrad(vec2 xz, Conic2D c){
    float x = xz.x, z = xz.y;
    return vec3(2.0*c.c0*x + c.c1*z + c.c2,
                0.0,
                c.c1*x + 2.0*c.c3*z + c.c4);
}

//the square column the diagram is cut to (infinite in y: the tubes are thin
//around y = 0 anyway, and the plate itself is a box)
float plateRegion(vec3 p, float halfWidth){
    vec2 d = abs(p.xz) - vec2(halfWidth);
    return max(d.x, d.y);
}

//nearest of the 15 lines through pairs of the six points, tubed. Each lies
//flat in y = 0, so an ordinary 3D line does the job.
float plateLineDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 15; i++){
        Line2D l = PLANE_LINES[i];
        d = min(d, lineDistance(p, vec3(l.point.x, 0.0, l.point.y),
                                   vec3(l.dir.x,   0.0, l.dir.y), r));
    }
    return d;
}

//nearest of the 6 conics, as a tube around {Q = 0} intersect {y = 0}
float plateConicDist(vec3 p, float r){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        Conic2D c = PLANE_CONICS[i];
        d = min(d, opCurveTube(plateConicVal(p.xz, c), plateConicGrad(p.xz, c),
                               p.y, vec3(0.0, 1.0, 0.0), r));
    }
    return d;
}

//the six blown-up points, as checkers standing on the plate. cylinderDistance
//adds its fillet to the HEIGHT (see primitives/cylinder.glsl), so the height
//argument is the true half-height minus the rounding.
float plateCheckerDist(vec3 p, float r, float halfH, float rnd, float yOff){
    float d = 1.0e6;
    for(int i = 0; i < 6; i++){
        vec3 c = p - vec3(POINTS[i].x, yOff, POINTS[i].y);
        d = min(d, cylinderDistance(c, r, halfH - rnd, rnd));
    }
    return d;
}


const float PLATE_HALF  = 2.0;    //the plate's xz half-width
const float PLATE_THICK = 0.05;   //and its half-thickness
const float PLATE_ROUND = 0.02;   //edge fillet (inflates, as the old Box did)
const float PLATE_TOP   = 0.05;   //curves ride the plate's top face
const float CHECK_HALF  = 0.03;   //checker half-height
const float CHECK_ROUND = 0.01;
const float CHECK_Y     = 0.08;   //checkers sit above the plate


// p is in the plate's own coordinates, with the origin at its centre
void blowUpDiagramDistance(vec3 p, float checkerRadius, float curveRadius,
                           out float plate, out float checkers, out float lines, out float conics){
    float region = plateRegion(p, PLATE_HALF);

    //the glass plate: a rounded slab. The old Box subtracted its
    //rounding from the distance, so the fillet INFLATES the extents.
    plate = boxDistance(p, vec3(PLATE_HALF, PLATE_THICK, PLATE_HALF)) - PLATE_ROUND;

    //the six points
    checkers = plateCheckerDist(p, checkerRadius, CHECK_HALF, CHECK_ROUND, CHECK_Y);

    //the 15 lines and 6 conics, riding the plate's top face and cut
    //to the plate's outline
    vec3 top = p - vec3(0.0, PLATE_TOP, 0.0);
    lines  = max(plateLineDist(top,  curveRadius), region);
    conics = max(plateConicDist(top, curveRadius), region);
}


// the plate's own corner reach, plus the checkers standing above it
float blowUpDiagramBound(vec3 p){
    return length(p - vec3(0.0, 0.05, 0.0)) - 2.95;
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

const int ID_DIAGRAM_PLATE = 0;
const int ID_DIAGRAM_CHECKERS = 1;
const int ID_DIAGRAM_LINES = 2;
const int ID_DIAGRAM_CONICS = 3;
const int ID_KEY = 4;
const int ID_ROOM = 5;

const int N_OBJ = 6;
float gSDF[N_OBJ];

//--- diagram -----------------------------------------------------------

void sdf_diagram(vec3 p, out float diagram_plate, out float diagram_checkers, out float diagram_lines, out float diagram_conics){
    vec3 q = p;
    blowUpDiagramDistance(q, checkerRadius, curveRadius, diagram_plate, diagram_checkers, diagram_lines, diagram_conics);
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
    vec3 q = p;
    return blowUpDiagramBound(q);
}

Material material_diagram_plate(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surface.transmit = 1.0;
    m.medium.ior       = 1.5;
    m.medium.absorb    = vec3(0.5, 0.3, 0.1);
    return m;
}

Material material_diagram_checkers(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.9, 0.25, 0.2);
    m.surface.specular  = vec3(0.9, 0.25, 0.2);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.8;
    return m;
}

Material material_diagram_lines(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.55);
    m.surface.specular  = vec3(0.55);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.8;
    return m;
}

Material material_diagram_conics(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.2, 0.45, 0.9);
    m.surface.specular  = vec3(0.2, 0.45, 0.9);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.8;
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
    sdf_diagram(p, gSDF[ID_DIAGRAM_PLATE], gSDF[ID_DIAGRAM_CHECKERS], gSDF[ID_DIAGRAM_LINES], gSDF[ID_DIAGRAM_CONICS]);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_DIAGRAM_PLATE) return sdf_diagram_plate(p);
    if(id == ID_DIAGRAM_CHECKERS) return sdf_diagram_checkers(p);
    if(id == ID_DIAGRAM_LINES) return sdf_diagram_lines(p);
    if(id == ID_DIAGRAM_CONICS) return sdf_diagram_conics(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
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
