//--- library: glsl/shapes/models/polytope4D.glsl ---
//----------------------------------------------------------------------------
// polytope4D: the six regular polytopes of R^4, as a wireframe (a ball at
// each vertex and a tube along each edge), projected stereographically from
// S^3 into R^3. The six named figures are in js/presets/polytopes.js.
//
// In the order the code runs:
//   1. the point is taken to the unit S^3 by the inverse projection;
//   2. the spin rotates it there. This turns the figure in 4D and does not
//      move it in 3D;
//   3. p4_fold reflects it into the fundamental domain of the Coxeter group.
//      After that, one vertex and four edges stand for the whole polytope;
//   4. the distances to that vertex and those edges are spherical, and p4_DD
//      turns each into the Euclidean distance seen under the projection.
//
// `type` is the Coxeter parameter (3, 4 or 5) and `coords` picks a point of
// the fundamental domain:
//   type 3, (0,1,0,0)   5-cell           type 4, (0,0,1,0)   24-cell
//   type 4, (0,1,0,0)   hypercube        type 5, (0,1,0,0)   120-cell
//   type 4, (0,0,0,1)   16-cell          type 5, (0,0,0,1)   600-cell
//
// The fold runs 3, 8 or 15 times for type 3, 4 or 5, so the 120-cell and the
// 600-cell cost much more than the others.
//
// The shape is one region. `partData` says whether a vertex or an edge was
// hit (docs/shape-data.md), and a material may choose by it. Both parts share
// one interior.
//
// There is no bound. The extent depends on the spin: as it turns, cells pass
// through the projection point and go off to infinity. To make the figure
// finite, clip it.
//----------------------------------------------------------------------------


//the two parts, as partData reports them
const int P4_VERTEX = 0;
const int P4_EDGE   = 1;


//how many times the fold must run for this Coxeter group
int p4_iterates(int type){
    if(type == 3){ return 3; }
    if(type == 4){ return 8; }
    if(type == 5){ return 15; }
    return 10;
}


//reflect into the fundamental domain
vec4 p4_fold(vec4 pos, vec4 nc, vec4 nd, int iterates){
    for(int i = 0; i < 15; i++){
        if(i > iterates){ break; }
        pos.xy = abs(pos.xy);
        float t = -2.*min(0., dot(pos, nc));
        pos += t*nc;
        t = -2.*min(0., dot(pos, nd));
        pos += t*nd;
    }
    return pos;
}


//a spherical distance on the unit S^3, given by its cosine ca and sine sa, as
//the Euclidean distance seen from a point at radius r under the projection
float p4_DD(float ca, float sa, float r){
    return r - (2.*r*ca - (1. - r*r)*sa)/((1. - r*r)*ca + 2.*r*sa + 1. + r*r);
}


float p4_toVertex(vec4 z, vec4 pVec, float r){
    float ca = dot(z, pVec);
    float sa = 0.5*length(pVec - z)*length(pVec + z);
    return p4_DD(ca, sa, r);
}


//distance to the edge in the plane of pVec and the mirror normal n
float p4_toSegment(vec4 z, vec4 n, vec4 pVec, float r){
    //pmin: z projected onto that plane, and then back onto the sphere
    float zn = dot(z, n), zp = dot(z, pVec), np = dot(n, pVec);
    float alpha = zp - zn*np, beta = zn - zp*np;
    vec4  pmin  = normalize(alpha*pVec + min(0., beta)*n);

    float ca = dot(z, pmin), sa = 0.5*length(pmin - z)*length(pmin + z);
    return p4_DD(ca, sa, r);
}


//the four edges left after the fold
float p4_toEdges(vec4 z, vec4 nc, vec4 nd, vec4 pVec, float r){
    float da = p4_toSegment(z, vec4(1., 0., 0., 0.), pVec, r);
    float db = p4_toSegment(z, vec4(0., 1., 0., 0.), pVec, r);
    float dc = p4_toSegment(z, nc, pVec, r);
    float dd = p4_toSegment(z, nd, pVec, r);
    return min(min(da, db), min(dc, dd));
}


//for (type, coords): the two mirror normals, and the point whose orbit is
//the polytope's vertices
void p4_setup(int type, vec4 coords, out vec4 nc, out vec4 nd, out vec4 pVec){
    float cospin  = cos(PI/float(type));
    float isinpin = 1./sin(PI/float(type));
    float scospin = sqrt(2./3. - cospin*cospin);
    float issinpin = 1./sqrt(3. - 4.*cospin*cospin);

    nc = 0.5*vec4(0., -1., sqrt(3.), 0.);
    nd = vec4(-cospin, -0.5, -0.5/sqrt(3.), scospin);

    vec4 pabc = vec4(0., 0., 0., 1.);
    vec4 pbdc = 0.5*sqrt(3.)*vec4(scospin, 0., 0., cospin);
    vec4 pcda = isinpin*vec4(0., 0.5*sqrt(3.)*scospin, 0.5*scospin, 1./sqrt(3.));
    vec4 pdba = issinpin*vec4(0., 0., 2.*scospin, 1./sqrt(3.));

    pVec = normalize(coords.x*pabc + coords.y*pbdc + coords.z*pcda + coords.w*pdba);
}


//project, spin, fold, and measure both parts
void p4_parts(vec3 p, int type, vec4 coords, vec3 spinAxis, float spinAngle,
              out float vertexDist, out float edgeDist){
    vec4 nc, nd, pVec;
    p4_setup(type, coords, nc, nd, pVec);

    //onto the sphere
    float r = length(p);
    vec4  z = vec4(2.*p, 1. - r*r)*(1./(1. + r*r));

    //spin it there, then fold
    z.xyw = rot3AxisAngle(normalize(spinAxis), spinAngle)*z.xyw;
    z = p4_fold(z, nc, nd, p4_iterates(type));

    vertexDist = p4_toVertex(z, pVec, r);
    edgeDist   = p4_toEdges(z, nc, nd, pVec, r);
}


// p is in the polytope's own coordinates. `spinAxis` and `spinAngle` (in
// degrees) are the rotation of S^3.
float polytope4DDistance(vec3 p, int type, vec4 coords, float vertexRad, float edgeRad,
                         vec3 spinAxis, float spinAngle){
    float v, e;
    p4_parts(p, type, coords, spinAxis, spinAngle, v, e);
    return min(v - vertexRad, e - edgeRad);
}


// which part was hit: P4_VERTEX or P4_EDGE
int polytope4DPartData(vec3 q, int type, vec4 coords, float vertexRad, float edgeRad,
                       vec3 spinAxis, float spinAngle){
    float v, e;
    p4_parts(q, type, coords, spinAxis, spinAngle, v, e);
    return (v - vertexRad < e - edgeRad) ? P4_VERTEX : P4_EDGE;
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

const int ID_HYPER = 0;
const int ID_DUAL = 1;
const int ID_KEY = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

//--- hyper -------------------------------------------------------------

const vec3 HYPER_P = vec3(0.0, 1.5, 0.0);

float sdf_hyper(vec3 p){
    vec3 q = p - HYPER_P;
    float d = polytope4DDistance(q, 4, vec4(0.0, 1.0, 0.0, 0.0), vertexRad, edgeRad, vec3(0.0, 1.0, 0.1), spin);
    return max(d, ballDistance(q, 6.0));
}

float bound_hyper(vec3 p){
    vec3 q = p - HYPER_P;
    return ballDistance(q, 6.0);
}

Material material_hyper(vec3 p, inout vec3 n){
    vec3 q = p - HYPER_P;
    int partData = polytope4DPartData(q, 4, vec4(0.0, 1.0, 0.0, 0.0), vertexRad, edgeRad, vec3(0.0, 1.0, 0.1), spin);
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = (partData == P4_VERTEX) ? vec3(0.6, 0.1, 0.1) : vec3(0.4);
    m.surface.roughness = 0.04;
    m.surface.gloss     = 0.2;
    return m;
}

//--- dual --------------------------------------------------------------

const vec3 DUAL_P = vec3(0.0, 1.5, 0.0);

float sdf_dual(vec3 p){
    vec3 q = p - DUAL_P;
    float d = polytope4DDistance(q, 4, vec4(0.0, 0.0, 0.0, 1.0), vertexRad, edgeRad, vec3(0.0, 1.0, 0.1), spin);
    return max(d, ballDistance(q, 6.0));
}

float bound_dual(vec3 p){
    vec3 q = p - DUAL_P;
    return ballDistance(q, 6.0);
}

Material material_dual(vec3 p, inout vec3 n){
    vec3 q = p - DUAL_P;
    int partData = polytope4DPartData(q, 4, vec4(0.0, 0.0, 0.0, 1.0), vertexRad, edgeRad, vec3(0.0, 1.0, 0.1), spin);
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = (partData == P4_VERTEX) ? vec3(0.12, 0.42, 0.5) : vec3(0.22, 0.3, 0.34);
    m.surface.roughness = 0.04;
    m.surface.gloss     = 0.2;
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
    gSDF[ID_HYPER] = sdf_hyper(p);
    gSDF[ID_DUAL] = sdf_dual(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_HYPER) return sdf_hyper(p);
    if(id == ID_DUAL) return sdf_dual(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_HYPER) return material_hyper(p, n);
    if(id == ID_DUAL) return material_dual(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_hyper = bound_hyper(p);
    d = min(d, (b_hyper > BOUND_MARGIN) ? b_hyper : sdf_hyper(p));
    float b_dual = bound_dual(p);
    d = min(d, (b_dual > BOUND_MARGIN) ? b_dual : sdf_dual(p));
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
