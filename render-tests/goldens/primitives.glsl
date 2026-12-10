//--- library: glsl/shapes/primitives/tetrahedron.glsl ---
//----------------------------------------------------------------------------
// tetrahedron: a regular tetrahedron standing on a face.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
// The apex is at y = size and the base at y = -size/3: the inradius is a
// third of the circumradius.
//
// Built as the icosahedron is (primitives/icosahedron.glsl), but with
// half-spaces in place of slabs, since a tetrahedron has no opposite faces:
// dot(p, n) <= r for each of the four faces. Exact on the faces and too small
// near edges and vertices, so it never oversteps.
//----------------------------------------------------------------------------


// the four face normals: the base's points straight down, and the three
// sides' each rise by 1/3 (two faces of a regular tetrahedron have normals at
// cos = -1/3). Their horizontal parts have length sqrt(8)/3 = 0.9428090, in
// the xz directions (0.8660254, 0.5), (-0.8660254, 0.5) and (0, -1).
const vec3 TETRA_NORMALS[4] = vec3[4](
    vec3( 0.0,       -1.0,        0.0),
    vec3( 0.8164966,  0.3333333,  0.4714045),
    vec3(-0.8164966,  0.3333333,  0.4714045),
    vec3( 0.0,        0.3333333, -0.9428090)
);


// p is in the tetrahedron's own coordinates, with the origin at the centre
float tetrahedronDistance(vec3 p, float size){
    float d = dot(p, TETRA_NORMALS[0]);
    for(int i = 1; i < 4; i++){
        d = max(d, dot(p, TETRA_NORMALS[i]));
    }
    return d - size/3.0;       //the faces are at the inradius
}


// the circumscribed sphere: the vertices are on it
float tetrahedronBound(vec3 p, float size){
    return length(p) - size;
}


//--- library: glsl/shapes/primitives/octahedron.glsl ---
//----------------------------------------------------------------------------
// octahedron: a regular octahedron.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
//
// Inigo Quilez's exact octahedron.
//----------------------------------------------------------------------------


// p is in the octahedron's own coordinates, with the origin at the centre.
// 0.57735027 = 1/sqrt(3).
float octahedronDistance(vec3 p, float size){
    vec3  a = abs(p);
    float m = a.x + a.y + a.z - size;

    vec3 q;
    if     (3.0*a.x < m){ q = a.xyz; }
    else if(3.0*a.y < m){ q = a.yzx; }
    else if(3.0*a.z < m){ q = a.zxy; }
    else                { return m*0.57735027; }

    float k = clamp(0.5*(q.z - q.y + size), 0.0, size);
    return length(vec3(q.x, q.y - size + k, q.z - k));
}


// the circumscribed sphere: the vertices are on it
float octahedronBound(vec3 p, float size){
    return length(p) - size;
}


//--- library: glsl/shapes/primitives/dodecahedron.glsl ---
//----------------------------------------------------------------------------
// dodecahedron: a regular dodecahedron.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
// The inradius is size/1.2584086.
//
// Built as the icosahedron is (primitives/icosahedron.glsl): the intersection
// of the slabs |dot(p, n)| <= r over the face normals. Six normals cover the
// twelve faces. They are the icosahedron's vertex directions, because the two
// solids are dual.
//----------------------------------------------------------------------------


// the six normals: (0, phi, 1) cycled over the three axes, normalized.
// phi = 1.6180340 and |(0, phi, 1)| = 1.9021130.
const vec3 DODECA_NORMALS[6] = vec3[6](
    vec3( 0.0,        0.8506508,  0.5257311),
    vec3( 0.0,       -0.8506508,  0.5257311),
    vec3( 0.5257311,  0.0,        0.8506508),
    vec3(-0.5257311,  0.0,        0.8506508),
    vec3( 0.8506508,  0.5257311,  0.0),
    vec3(-0.8506508,  0.5257311,  0.0)
);


// p is in the dodecahedron's own coordinates, with the origin at the centre
float dodecahedronDistance(vec3 p, float size){
    float r = size/1.2584086;      //the inradius, where the faces are
    vec3  q = p/r;
    float d = 0.0;
    for(int i = 0; i < 6; i++){
        d = max(d, abs(dot(q, DODECA_NORMALS[i])));
    }
    return (d - 1.0)*r;
}


// the circumscribed sphere: the vertices are on it
float dodecahedronBound(vec3 p, float size){
    return length(p) - size;
}


//--- library: glsl/shapes/primitives/icosahedron.glsl ---
//----------------------------------------------------------------------------
// icosahedron: a regular icosahedron.
//
// `size` is the circumradius (centre to vertex), as for all four platonic
// solids, so at one size they fit the same ball.
// The inradius is size/1.2584086.
//
// A polyhedron as an intersection of slabs: for each face normal n the solid
// has |dot(p, n)| <= r, so the max over the normals, minus r, estimates the
// distance. It is exact on the faces and too small near edges and vertices,
// so it never oversteps.
//
// Ten normals cover the twenty faces, since |dot| takes a normal and its
// opposite together. They are the dodecahedron's vertex directions, because
// the two solids are dual.
//----------------------------------------------------------------------------


// the ten normals: the four cube diagonals (1,1,1)/sqrt(3), and (0, 1, phi^2)
// cycled over the three axes, normalized. phi = 1.6180340,
// phi^2 = 2.6180340 and |(0, 1, phi^2)| = 2.8025171.
const vec3 ICOSA_NORMALS[10] = vec3[10](
    vec3( 0.5773503,  0.5773503,  0.5773503),
    vec3(-0.5773503,  0.5773503,  0.5773503),
    vec3( 0.5773503, -0.5773503,  0.5773503),
    vec3( 0.5773503,  0.5773503, -0.5773503),
    vec3( 0.0,        0.3568221,  0.9341724),
    vec3( 0.0,       -0.3568221,  0.9341724),
    vec3( 0.9341724,  0.0,        0.3568221),
    vec3(-0.9341724,  0.0,        0.3568221),
    vec3( 0.3568221,  0.9341724,  0.0),
    vec3(-0.3568221,  0.9341724,  0.0)
);


// p is in the icosahedron's own coordinates, with the origin at the centre
float icosahedronDistance(vec3 p, float size){
    float r = size/1.2584086;      //the inradius, where the faces are
    vec3  q = p/r;
    float d = 0.0;
    for(int i = 0; i < 10; i++){
        d = max(d, abs(dot(q, ICOSA_NORMALS[i])));
    }
    return (d - 1.0)*r;
}


// the circumscribed sphere: the vertices are on it
float icosahedronBound(vec3 p, float size){
    return length(p) - size;
}


//--- library: glsl/shapes/primitives/capsule.glsl ---
//----------------------------------------------------------------------------
// capsule: the segment from a to b, thickened by `radius`. Exact: the distance
// to the segment, minus the radius.
//----------------------------------------------------------------------------


// p, a and b are in the capsule's own coordinates (Inigo Quilez's formula)
float capsuleDistance(vec3 p, vec3 a, vec3 b, float radius){
    vec3  pa = p - a;
    vec3  ba = b - a;
    float h  = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0);
    return length(pa - ba*h) - radius;
}


//--- library: glsl/shapes/primitives/ellipsoid.glsl ---
//----------------------------------------------------------------------------
// ellipsoid: `radii` are the three semi-axes.
//
// Inigo Quilez's approximate ellipsoid. There is no closed form for the exact
// distance. This one is accurate near the surface and gets worse far away,
// badly so for a long thin ellipsoid, where a march could overstep. The
// bounding sphere is used far away and the estimate only near the surface.
//----------------------------------------------------------------------------


// p is in the ellipsoid's own coordinates, with the origin at the centre
float ellipsoidDistance(vec3 p, vec3 radii){
    float k0 = length(p/radii);
    float k1 = length(p/(radii*radii));
    return k0*(k0 - 1.0)/max(k1, 1.0e-7);
}


// the bounding sphere, with the largest semi-axis as its radius
float ellipsoidBound(vec3 p, vec3 radii){
    return length(p) - max(radii.x, max(radii.y, radii.z));
}


//--- library: glsl/shapes/primitives/boxFrame.glsl ---
//----------------------------------------------------------------------------
// boxFrame: the twelve edges of a box, as square struts. `halfSize` is the
// box's half-widths and `edge` the strut thickness.
//
// Inigo Quilez's formula, exact: the union of three bundles of struts, one
// along each axis.
//----------------------------------------------------------------------------


// p is in the frame's own coordinates, with the origin at the centre
float boxFrameDistance(vec3 p, vec3 halfSize, float edge){
    vec3 d = abs(p) - halfSize;
    vec3 q = abs(d + edge) - edge;
    return min(min(
        length(max(vec3(d.x, q.y, q.z), 0.0)) + min(max(d.x, max(q.y, q.z)), 0.0),
        length(max(vec3(q.x, d.y, q.z), 0.0)) + min(max(q.x, max(d.y, q.z)), 0.0)),
        length(max(vec3(q.x, q.y, d.z), 0.0)) + min(max(q.x, max(q.y, d.z)), 0.0));
}


//--- library: glsl/shapes/primitives/doubleCone.glsl ---
//----------------------------------------------------------------------------
// doubleCone: an hourglass. Two cones meet at a point at the origin, each
// `height` tall and opening to `radius`. The whole is 2*height along y.
//
// Built by folding y and evaluating one cone. The fold is a reflection and
// the shape is symmetric, so this is exact.
//----------------------------------------------------------------------------


// p is in the hourglass's own coordinates: origin at the waist, axis y
float doubleConeDistance(vec3 p, float height, float radius){
    vec3 q = opSymY(p);                                              //fold to y >= 0
    return coneDistance(q - vec3(0.0, 0.5*height, 0.0), 0.5*height, 0.0, radius);
}


// the bounding sphere, through the rim at (radius, height)
float doubleConeBound(vec3 p, float height, float radius){
    return length(p) - length(vec2(radius, height));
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
float roomTrace(Vector tv, vec3 centre, vec3 halfSize){
    vec3  o  = tv.pos - centre;
    vec3  t0 = (-halfSize - o)/tv.dir;
    vec3  t1 = ( halfSize - o)/tv.dir;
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


//--- the objects, inner to outer
const int ID_TETRA = 0;
const int ID_OCTA = 1;
const int ID_DODECA = 2;
const int ID_ICOSA = 3;
const int ID_CONE = 4;
const int ID_CYL = 5;
const int ID_TORUS = 6;
const int ID_CAPS = 7;
const int ID_EGG = 8;
const int ID_FRAME = 9;
const int ID_HOUR = 10;
const int ID_KEY = 11;
const int ID_ROOM = 12;

const int N_OBJ = 13;
float gSDF[N_OBJ];


//--- tetra -------------------------------------------------------------

const vec3 TETRA_P = vec3(-4.6, 7.4, 0.0);

float sdf_tetra(vec3 p){
    vec3 q = p - TETRA_P;
    return tetrahedronDistance(q, solidSize);
}

float bound_tetra(vec3 p){
    vec3 q = p - TETRA_P;
    return tetrahedronBound(q, solidSize);
}

Material material_tetra(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- octa --------------------------------------------------------------

const vec3 OCTA_P = vec3(-1.5, 7.4, 0.0);

float sdf_octa(vec3 p){
    vec3 q = p - OCTA_P;
    return octahedronDistance(q, solidSize);
}

float bound_octa(vec3 p){
    vec3 q = p - OCTA_P;
    return octahedronBound(q, solidSize);
}

Material material_octa(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- dodeca ------------------------------------------------------------

const vec3 DODECA_P = vec3(1.5, 7.4, 0.0);

float sdf_dodeca(vec3 p){
    vec3 q = p - DODECA_P;
    return dodecahedronDistance(q, solidSize);
}

float bound_dodeca(vec3 p){
    vec3 q = p - DODECA_P;
    return dodecahedronBound(q, solidSize);
}

Material material_dodeca(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- icosa -------------------------------------------------------------

const vec3 ICOSA_P = vec3(4.6, 7.4, 0.0);

float sdf_icosa(vec3 p){
    vec3 q = p - ICOSA_P;
    return icosahedronDistance(q, solidSize);
}

float bound_icosa(vec3 p){
    vec3 q = p - ICOSA_P;
    return icosahedronBound(q, solidSize);
}

Material material_icosa(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- cone --------------------------------------------------------------

const vec3 CONE_P = vec3(-4.6, 4.0, 0.0);

float sdf_cone(vec3 p){
    vec3 q = p - CONE_P;
    return coneDistance(q, 1.1, 1.0, coneTop);
}

Material material_cone(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- cyl ---------------------------------------------------------------

const vec3 CYL_P = vec3(-1.5, 4.0, 0.0);

float sdf_cyl(vec3 p){
    vec3 q = p - CYL_P;
    return cylinderDistance(q, 1.0, 1.1, rimRound);
}

Material material_cyl(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- torus -------------------------------------------------------------

const vec3 TORUS_P = vec3(1.5, 4.0, 0.0);

float sdf_torus(vec3 p){
    vec3 q = p - TORUS_P;
    return torusDistance(q, 1.0, tubeRadius);
}

Material material_torus(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- caps --------------------------------------------------------------

const vec3 CAPS_P = vec3(4.6, 4.0, 0.0);

float sdf_caps(vec3 p){
    vec3 q = p - CAPS_P;
    return capsuleDistance(q, vec3(-0.7, -0.6, 0.0), vec3(0.7, 0.6, 0.0), capRadius);
}

Material material_caps(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- egg ---------------------------------------------------------------

const vec3 EGG_P = vec3(-3.1, 1.3, 0.0);

float sdf_egg(vec3 p){
    vec3 q = p - EGG_P;
    return ellipsoidDistance(q, vec3(1.3, 0.85, 0.95));
}

float bound_egg(vec3 p){
    vec3 q = p - EGG_P;
    return ellipsoidBound(q, vec3(1.3, 0.85, 0.95));
}

Material material_egg(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- frame -------------------------------------------------------------

const vec3 FRAME_P = vec3(0.0, 1.3, 0.0);

float sdf_frame(vec3 p){
    vec3 q = p - FRAME_P;
    return boxFrameDistance(q, vec3(1.0), frameEdge);
}

Material material_frame(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- hour --------------------------------------------------------------

const vec3 HOUR_P = vec3(3.1, 1.5, 0.0);

float sdf_hour(vec3 p){
    vec3 q = p - HOUR_P;
    return doubleConeDistance(q, 1.2, hourFlare);
}

float bound_hour(vec3 p){
    vec3 q = p - HOUR_P;
    return doubleConeBound(q, 1.2, hourFlare);
}

Material material_hour(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = vec3(0.74, 0.69, 0.61);
    return m;
}


//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(8.0, 16.0, 12.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return sphereDistance(q, 3.2);
}

float trace_key(Vector tv){
    return sphereTrace(tv, KEY_P, 3.2);
}

Material material_key(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //light
    m.surf.emit = 160.0*vec3(0.9);
    return m;
}


//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 12.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(16.0, 12.0, 34.0));
}

float trace_room(Vector tv){
    return roomTrace(tv, ROOM_P, vec3(16.0, 12.0, 34.0));
}

Material material_room(vec3 p, inout Vector n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(16.0, 12.0, 34.0));
    if(faceData == ROOM_CEILING){
        Material m = defaultMaterial();      //light
        m.surf.emit = roomLight*vec3(1.0);
        return m;
    }
    if(faceData == ROOM_FLOOR){
        Material m = defaultMaterial();      //matte
        m.surf.diffuse = floorColor;
        return m;
    }
    if(faceData == ROOM_LEFT){
        Material m = defaultMaterial();      //matte
        m.surf.diffuse = warmColor;
        return m;
    }
    if(faceData == ROOM_RIGHT){
        Material m = defaultMaterial();      //matte
        m.surf.diffuse = coolColor;
        return m;
    }
    Material m = defaultMaterial();      //matte
    m.surf.diffuse = wallColor;
    return m;
}


//--- the lists ---------------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_TETRA] = sdf_tetra(p);
    gSDF[ID_OCTA] = sdf_octa(p);
    gSDF[ID_DODECA] = sdf_dodeca(p);
    gSDF[ID_ICOSA] = sdf_icosa(p);
    gSDF[ID_CONE] = sdf_cone(p);
    gSDF[ID_CYL] = sdf_cyl(p);
    gSDF[ID_TORUS] = sdf_torus(p);
    gSDF[ID_CAPS] = sdf_caps(p);
    gSDF[ID_EGG] = sdf_egg(p);
    gSDF[ID_FRAME] = sdf_frame(p);
    gSDF[ID_HOUR] = sdf_hour(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_TETRA){ return sdf_tetra(p); }
    if(id == ID_OCTA){ return sdf_octa(p); }
    if(id == ID_DODECA){ return sdf_dodeca(p); }
    if(id == ID_ICOSA){ return sdf_icosa(p); }
    if(id == ID_CONE){ return sdf_cone(p); }
    if(id == ID_CYL){ return sdf_cyl(p); }
    if(id == ID_TORUS){ return sdf_torus(p); }
    if(id == ID_CAPS){ return sdf_caps(p); }
    if(id == ID_EGG){ return sdf_egg(p); }
    if(id == ID_FRAME){ return sdf_frame(p); }
    if(id == ID_HOUR){ return sdf_hour(p); }
    if(id == ID_KEY){ return sdf_key(p); }
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_TETRA){ return material_tetra(p, n); }
    if(id == ID_OCTA){ return material_octa(p, n); }
    if(id == ID_DODECA){ return material_dodeca(p, n); }
    if(id == ID_ICOSA){ return material_icosa(p, n); }
    if(id == ID_CONE){ return material_cone(p, n); }
    if(id == ID_CYL){ return material_cyl(p, n); }
    if(id == ID_TORUS){ return material_torus(p, n); }
    if(id == ID_CAPS){ return material_caps(p, n); }
    if(id == ID_EGG){ return material_egg(p, n); }
    if(id == ID_FRAME){ return material_frame(p, n); }
    if(id == ID_HOUR){ return material_hour(p, n); }
    if(id == ID_KEY){ return material_key(p, n); }
    return material_room(p, n);
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;
    float b_tetra = bound_tetra(p);
    d = min(d, (b_tetra > BOUND_MARGIN) ? b_tetra : sdf_tetra(p));
    float b_octa = bound_octa(p);
    d = min(d, (b_octa > BOUND_MARGIN) ? b_octa : sdf_octa(p));
    float b_dodeca = bound_dodeca(p);
    d = min(d, (b_dodeca > BOUND_MARGIN) ? b_dodeca : sdf_dodeca(p));
    float b_icosa = bound_icosa(p);
    d = min(d, (b_icosa > BOUND_MARGIN) ? b_icosa : sdf_icosa(p));
    d = min(d, sdf_cone(p));
    d = min(d, sdf_cyl(p));
    d = min(d, sdf_torus(p));
    d = min(d, sdf_caps(p));
    float b_egg = bound_egg(p);
    d = min(d, (b_egg > BOUND_MARGIN) ? b_egg : sdf_egg(p));
    d = min(d, sdf_frame(p));
    float b_hour = bound_hour(p);
    d = min(d, (b_hour > BOUND_MARGIN) ? b_hour : sdf_hour(p));
    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_key(tv));
    d = min(d, trace_room(tv));
    return d;
}

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = KEY_P; r = 3.2;
}
