//--- library: glsl/shapes/tilings/hyperbolicHoneycomb.glsl ---
//----------------------------------------------------------------------------
// hyperbolicHoneycomb: the {4,4,5} Coxeter honeycomb of H^3, in the upper
// half-space model. Points are in the Euclidean half-space z > 0, and the
// plane z = 0 is the ideal boundary. Rays are straight Euclidean lines: this
// is a view of the model, not of hyperbolic space from inside.
//
// The method: find the hyperbolic distances to the chamber's edges, vertex
// and face, and turn each into a Euclidean estimate (hc_toEuclid).
//
// Two data outputs (docs/shape-data.md):
//   regionData  int   which part of the chamber is nearest (HC_SEG_A to
//                     HC_FLOOR)
//   floorData   vec2  the grid on the boundary: (checker cell, distance to
//                     the nearest chamber wall). A cell below 0 means the
//                     fold ran out of iterations.
//----------------------------------------------------------------------------


// the chamber's geometry
const float HC_INV_PHI       = 0.6180339887498948482;
const float HC_INV_SQRT2     = 0.7071067811865475;
const float HC_MIRROR_R      = 2.0 * HC_INV_PHI;      // radius of the mirror sphere
const vec3  HC_MIRROR_C      = vec3(0.0, 1.0, 0.0);   // centre of the mirror sphere

const vec3  HC_VERTEX_0      = vec3(0.0, 1.0, 2.0);
const vec3  HC_FACE_BD_C     = vec3(1.0, 0.0, 0.0);
const float HC_FACE_BD_R     = 2.4494897427831780982; // sqrt(6)

const vec2  HC_EDGE_A_OTHER  = vec2( 2.0, 1.0);
const vec2  HC_EDGE_A_TARGET = vec2(-2.0, 1.0);
const vec2  HC_EDGE_B_OTHER  = vec2(-1.4142135623730951, 1.0 - 1.4142135623730951);
const vec2  HC_EDGE_B_TARGET = vec2( 1.4142135623730951, 1.0 + 1.4142135623730951);
const vec2  HC_EDGE_C_TARGET = vec2(0.0, 1.0);
const vec2  HC_EDGE_D_OTHER  = vec2(0.0,  2.2360679774997898);
const vec2  HC_EDGE_D_TARGET = vec2(0.0, -2.2360679774997898);

// thickness of the edges, vertex and face, and the height of the floor
const float HC_VERTEX_SIZE   = 0.085;
const float HC_EDGE_SIZE     = 0.04254;
const float HC_FACE_THICK    = 0.028;
const float HC_FLOOR_Z       = 1.0e-3;

// the march steps by this fraction of the distance, which keeps it from
// stepping through the thin edges. Chosen by eye.
const float HC_FUDGE         = 0.9;

// the parts of the chamber, as regionData reports them
const int HC_NONE   = -1;
const int HC_SEG_A  = 0;
const int HC_SEG_B  = 1;
const int HC_SEG_C  = 2;
const int HC_SEG_D  = 3;
const int HC_VERTEX = 4;
const int HC_FACE   = 5;
const int HC_FLOOR  = 6;

struct HcMap{ float d; int mat; };


//--- hyperbolic geometry in the upper half-space model ----------------------

float hc_asinh(float x){
    float ax = abs(x);
    return sign(x) * log(ax + sqrt(ax*ax + 1.0));
}

float hc_acosh(float x){
    x = max(x, 1.0);
    return log(x + sqrt(max(x*x - 1.0, 0.0)));
}

//hyperbolic distance between two points of the half-space model
float hc_pointDist(vec3 a, vec3 b){
    float za = max(a.z, 1e-8);
    float zb = max(b.z, 1e-8);
    float ch = 1.0 + dot(a-b, a-b) / (2.0*za*zb);
    return hc_acosh(ch);
}

//hyperbolic distance from p to the hemisphere (a hyperbolic plane) with centre c and radius r
float hc_spherePlaneDist(vec3 p, vec3 c, float r){
    vec3 q = p - c;
    return abs(hc_asinh((dot(q,q) - r*r) / (2.0*r*max(p.z, 1e-8))));
}

//inversion in the unit sphere centred at a boundary point c
vec3 hc_boundaryInvert(vec3 p, vec2 c){
    vec3 q = p - vec3(c, 0.0);
    return q / max(dot(q,q), 1e-20);
}

//move the geodesic with ends a, b on the boundary to the vertical axis
vec3 hc_geodesicToVertical(vec3 p, vec2 a, vec2 b){
    vec3 q = hc_boundaryInvert(p, b);
    vec2 ab = a - b;
    q.xy -= ab / max(dot(ab,ab), 1e-20);
    return q;
}

//hyperbolic distance to an edge: a geodesic that ends at VERTEX_0
float hc_rayDistFinite(vec3 p, vec2 otherEnd, vec2 targetEnd){
    vec3 q  = hc_geodesicToVertical(p, otherEnd, targetEnd);
    vec3 q0 = hc_geodesicToVertical(HC_VERTEX_0, otherEnd, targetEnd);
    float dLine = hc_asinh(length(q.xy) / max(q.z, 1e-8));
    return (length(q) >= q0.z) ? dLine : hc_pointDist(p, HC_VERTEX_0);
}

//the same, for the edge that runs straight down to the boundary
float hc_rayDistVertical(vec3 p, vec2 targetEnd){
    vec3 q  = hc_boundaryInvert(p, targetEnd);
    vec3 q0 = hc_boundaryInvert(HC_VERTEX_0, targetEnd);
    float dLine = hc_asinh(length(q.xy) / max(q.z, 1e-8));
    return (length(q) >= q0.z) ? dLine : hc_pointDist(p, HC_VERTEX_0);
}

//turn a signed hyperbolic distance into a Euclidean one that never oversteps.
//A hyperbolic ball of radius d about a point at height z is a Euclidean ball
//that reaches down to z·e^-d. So the Euclidean distance is at least
//z·(1 - e^-d), on either side of the surface.
float hc_toEuclid(float dh, float z){
    return sign(dh) * z * (1.0 - exp(-abs(dh)));
}


//--- folding the point into the fundamental chamber --------------------------

float hc_triWave(float x, inout int parity){
    float cell = floor(x);
    float f = x - cell;
    if(mod(cell, 2.0) > 0.5){ f = 1.0 - f; parity = 1 - parity; }
    return f;
}

//the fold of the (4,4) triangle group in the xy plane
void hc_foldAffine(inout vec2 p, inout int parity){
    p.x = hc_triWave(p.x, parity);
    p.y = hc_triWave(p.y, parity);
    if(p.x + p.y > 1.0){ p = vec2(1.0 - p.y, 1.0 - p.x); parity = 1 - parity; }
}

//fold a 3D point: alternate that fold with inversion in the mirror sphere
bool hc_foldPoint(inout vec3 p, out int parity, int maxIter){
    parity = 0;
    float r2 = HC_MIRROR_R * HC_MIRROR_R;
    for(int i=0;i<maxIter;i++){
        hc_foldAffine(p.xy, parity);
        vec3 q = p - HC_MIRROR_C;
        float d2 = dot(q,q);
        if(d2 >= r2*(1.0 - 2e-7)) return true;
        p = HC_MIRROR_C + q * (r2 / max(d2, 1e-20));
        parity = 1 - parity;
    }
    return false;
}

//fold a point of the boundary (2D), for the floor pattern
bool hc_foldBoundary(inout vec2 p, out int parity, int maxIter){
    parity = 0;
    float r2 = HC_MIRROR_R * HC_MIRROR_R;
    for(int i=0;i<maxIter;i++){
        hc_foldAffine(p, parity);
        vec2 q = p - HC_MIRROR_C.xy;
        float d2 = dot(q,q);
        if(d2 >= r2*(1.0 - 2e-7)) return true;
        p = HC_MIRROR_C.xy + q * (r2 / max(d2, 1e-20));
        parity = 1 - parity;
    }
    return false;
}

float hc_boundaryMirrorDist(vec2 p){
    float dA = abs(p.x);
    float dD = abs(p.y);
    float dB = abs((p.x + p.y - 1.0) * HC_INV_SQRT2);
    float dC = abs(length(p - HC_MIRROR_C.xy) - HC_MIRROR_R);
    return min(min(dA, dD), min(dB, dC));
}

//from the half-space the scene uses to the chamber's coordinates
vec3 hc_toAffine(vec3 p){
    float r2 = max(dot(p,p), 1e-20);
    vec3 q = p / r2;
    return vec3(HC_MIRROR_R*q.x, 1.0 - HC_MIRROR_R*q.y, HC_MIRROR_R*q.z);
}

vec2 hc_boundaryToAffine(vec2 p){
    float r2 = max(dot(p,p), 1e-20);
    return vec2(HC_MIRROR_R*p.x/r2, 1.0 - HC_MIRROR_R*p.y/r2);
}


//--- the distance, and which part is nearest ---------------------------------

HcMap hc_mapScene(vec3 worldP, int foldIter){
    HcMap res;
    //the floor at the ideal boundary
    res.d = worldP.z - HC_FLOOR_Z;
    res.mat = HC_FLOOR;

    //below the boundary the point is inside the floor, and there is nothing
    //else to measure
    if(worldP.z <= 0.0) return res;

    //fold into the chamber
    vec3 p = hc_toAffine(worldP);
    int parity;
    if(!hc_foldPoint(p, parity, foldIter)) return res;

    //hyperbolic distances to the chamber's four edges, its vertex and its face
    float hA = hc_rayDistFinite(p, HC_EDGE_A_OTHER, HC_EDGE_A_TARGET) - HC_EDGE_SIZE;
    float hB = hc_rayDistFinite(p, HC_EDGE_B_OTHER, HC_EDGE_B_TARGET) - HC_EDGE_SIZE;
    float hC = hc_rayDistVertical(p, HC_EDGE_C_TARGET)                - HC_EDGE_SIZE;
    float hD = hc_rayDistFinite(p, HC_EDGE_D_OTHER, HC_EDGE_D_TARGET) - HC_EDGE_SIZE;
    float hV = hc_pointDist(p, HC_VERTEX_0)                           - HC_VERTEX_SIZE;

    float hF = 1e6;
    float gateB = p.x*p.x + 10.0*p.x + p.y*p.y + p.z*p.z - 5.0;
    float gateD = p.x*p.x +  4.0*p.x + p.y*p.y - 6.0*p.y + p.z*p.z + 1.0;
    if(gateB >= 0.0 && gateD >= 0.0){
        hF = hc_spherePlaneDist(p, HC_FACE_BD_C, HC_FACE_BD_R) - HC_FACE_THICK;
    }

    //turn each into a Euclidean distance and keep the nearest
    float z = worldP.z;
    float dA = hc_toEuclid(hA, z);
    float dB = hc_toEuclid(hB, z);
    float dC = hc_toEuclid(hC, z);
    float dD = hc_toEuclid(hD, z);
    float dV = hc_toEuclid(hV, z);
    float dF = hc_toEuclid(hF, z);

    if(dA < res.d){ res.d = dA; res.mat = HC_SEG_A; }
    if(dB < res.d){ res.d = dB; res.mat = HC_SEG_B; }
    if(dC < res.d){ res.d = dC; res.mat = HC_SEG_C; }
    if(dD < res.d){ res.d = dD; res.mat = HC_SEG_D; }
    if(dV < res.d){ res.d = dV; res.mat = HC_VERTEX; }
    if(dF < res.d){ res.d = dF; res.mat = HC_FACE; }
    return res;
}


//--- the shape ---------------------------------------------------------------

// p is in the honeycomb's own coordinates: the half-space z > 0
float hyperbolicHoneycombDistance(vec3 p, int iterations){
    return HC_FUDGE * hc_mapScene(p, iterations).d;
}

// which part of the chamber is nearest: HC_SEG_A to HC_FLOOR, or HC_NONE
int hyperbolicHoneycombRegionData(vec3 q, int iterations){
    return hc_mapScene(q, iterations).mat;
}

// the grid on the boundary: (checker cell, distance to the nearest chamber
// wall). The cell is 0 or 1, or -1 if the fold ran out of iterations.
vec2 hyperbolicHoneycombFloorData(vec3 q, int iterations){
    vec2 p = hc_boundaryToAffine(q.xy);
    int parity;
    if(!hc_foldBoundary(p, parity, iterations)) return vec2(-1.0, 0.0);
    return vec2(float(parity), hc_boundaryMirrorDist(p));
}

vec3 honeycombColor(int region, vec2 floorCell){
    if(region == HC_FLOOR){
        vec3 f = floorCell.x < 0.0 ? /*colLine*/vec3(0.72, 0.55, 0.3)
               : (floorCell.x < 0.5 ? /*colFloor1*/vec3(0.34, 0.13, 0.09) : /*colFloor2*/vec3(0.06, 0.25, 0.28));
        float aa = 0.5*0.00334458;
        return mix(f, /*colLine*/vec3(0.72, 0.55, 0.3), 1.0 - smoothstep(0.00334458 - aa, 0.00334458 + aa, floorCell.y));
    }

    vec3 c = /*colSegA*/vec3(0.55, 0.24, 0.13);
    if(region == HC_SEG_B)  c = /*colSegB*/vec3(0.08, 0.38, 0.4);
    if(region == HC_SEG_C)  c = /*colSegC*/vec3(0.06, 0.18, 0.2);
    if(region == HC_SEG_D)  c = /*colSegD*/vec3(0.46, 0.32, 0.18);
    if(region == HC_VERTEX) c = /*colVertex*/vec3(0.76, 0.66, 0.5);
    if(region == HC_FACE)   c = /*colFace*/vec3(0.4, 0.4, 0.65);
    return c;
}

//--- Objects, inner to outer -------------------------------------------

const int ID_HONEY = 0;
const int ID_LIGHT = 1;

const int N_OBJ = 2;
float gSDF[N_OBJ];

//--- honey -------------------------------------------------------------

float sdf_honey(vec3 p){
    vec3 q = p;
    return hyperbolicHoneycombDistance(q, foldDepth);
}

Material material_honey(vec3 p, inout vec3 n){
    vec3 q = p;
    int regionData = hyperbolicHoneycombRegionData(q, foldDepth);
    vec2 floorData = hyperbolicHoneycombFloorData(q, foldDepth);
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = honeycombColor(regionData, floorData);
    m.surface.roughness = 0.0225;
    m.surface.gloss     = 0.2;
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(0.04, -2.24, 0.92);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 0.45);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 0.45);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 22.0*vec3(0.95, 0.88, 0.77);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_HONEY] = sdf_honey(p);
    gSDF[ID_LIGHT] = sdf_light(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_HONEY) return sdf_honey(p);
    return sdf_light(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_HONEY) return material_honey(p, n);
    return material_light(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_honey(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_light(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LIGHT_P; r = 0.45;
}
