//--- library: glsl/shapes/models/hypDod.glsl ---
//----------------------------------------------------------------------------
// hypDod: the right-angled dodecahedron of H^3, in the ball (Poincaré) model.
//
// In the ball model a hyperbolic plane is a Euclidean sphere that meets the
// unit sphere at right angles. So the solid is the unit ball with twelve such
// spheres removed, one for each face.
//
// A face sphere at distance d with radius r meets the unit sphere at right
// angles when d^2 = r^2 + 1. For the right-angled dodecahedron, c = 2/phi
// gives r = sqrt(c) and d = sqrt(c + 1). So there is no size parameter.
//
// The faces point in the icosahedron's vertex directions, (0, ±1, ±phi)
// cycled, as in primitives/dodecahedron.glsl.
//
// `rCent` removes a sphere from the middle, leaving a shell. At rCent <= 0
// the solid is whole.
//----------------------------------------------------------------------------


// the six face directions, up to sign: (0, 1, phi) cycled over the axes and
// normalized. phi = 1.6180340 and |(0, 1, phi)| = 1.9021130.
const vec3 HYPDOD_FACES[6] = vec3[6](
    vec3( 0.0,        0.5257311,  0.8506508),
    vec3( 0.8506508,  0.0,        0.5257311),
    vec3( 0.5257311,  0.8506508,  0.0),
    vec3( 0.0,       -0.5257311,  0.8506508),
    vec3( 0.8506508,  0.0,       -0.5257311),
    vec3(-0.5257311,  0.8506508,  0.0)
);


// p is in the solid's own coordinates, with the origin at the centre of the ball
float hypDodDistance(vec3 p, float rCent){
    const float HYPDOD_R = 1.1117859;                    // sqrt(c),     c = 2/phi
    const float HYPDOD_D = 1.4953488;                    // sqrt(c + 1)

    float dist = length(p) - 1.0;                        //the unit ball

    //remove the twelve face spheres: each direction and its opposite
    for(int i = 0; i < 6; i++){
        vec3 v = HYPDOD_FACES[i];
        dist = max(dist, -(length(p - HYPDOD_D*v) - HYPDOD_R));
        dist = max(dist, -(length(p + HYPDOD_D*v) - HYPDOD_R));
    }

    //remove the middle, if asked
    if(rCent > 0.0){
        dist = smax(dist, rCent - length(p), 0.1);
    }
    return dist;
}


// the solid is the unit ball with parts removed, so the unit ball contains it
float hypDodBound(vec3 p, float rCent){
    return length(p) - 1.0;
}

//--- library: glsl/shapes/models/hypCoxCube.glsl ---
//----------------------------------------------------------------------------
// hypCoxCube: a cube in H^3 with dihedral angle 2*pi/dihedral, in the ball
// (Poincaré) model.
//
// Built as models/hypDod.glsl is: in the ball model a hyperbolic plane is a
// Euclidean sphere that meets the unit sphere at right angles. So the solid
// is the unit ball with six such spheres removed, one for each face, along
// the coordinate axes.
//
// With theta2 = pi/dihedral, a face sphere is at distance d with radius r:
//     d = 1/sqrt(1 - 1/(2 sin^2(theta2))),    r = sqrt(d*d - 1)
//
// dihedral must be below 4. At 4 the square root is of 0 and d is infinite
// (the flat, Euclidean case); above 4 there is no such solid. Useful values
// are about 2 to 3.9. At dihedral = 2.5 this gives the face spheres of the
// right-angled dodecahedron in hypDod.glsl.
//
// `rCent` removes a sphere from the middle, leaving a shell. At rCent <= 0
// the solid is whole.
//----------------------------------------------------------------------------


// p is in the solid's own coordinates, with the origin at the centre of the ball
float hypCoxCubeDistance(vec3 p, float dihedral, float rCent){
    float theta2 = PI/dihedral;                          //half the dihedral angle
    float denom  = 2.*sin(theta2)*sin(theta2);
    float d      = 1./sqrt(1. - 1./denom);               //distance to a face sphere's centre
    float r      = sqrt(d*d - 1.);                       //and its radius

    float dist = length(p) - 1.0;                        //the unit ball

    //remove the six face spheres, at + and - each axis
    for(int i = 0; i < 3; i++){
        vec3 v = vec3(i == 0 ? 1.0 : 0.0, i == 1 ? 1.0 : 0.0, i == 2 ? 1.0 : 0.0);
        dist = max(dist, -(length(p - d*v) - r));
        dist = max(dist, -(length(p + d*v) - r));
    }

    //remove the middle, if asked
    if(rCent > 0.0){
        dist = max(dist, rCent - length(p));
    }
    return dist;
}


// the solid is the unit ball with parts removed, so the unit ball contains it
float hypCoxCubeBound(vec3 p, float dihedral, float rCent){
    return length(p) - 1.0;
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

const int ID_DODEC = 0;
const int ID_COXCUBE = 1;
const int ID_KEY = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

//--- dodec -------------------------------------------------------------

const vec3 DODEC_P = vec3(-3.0, 4.2, 0.0);

vec3 toLocal_dodec(vec3 p){
    return (p - DODEC_P)/vec3(3.2);
}

float sdf_dodec(vec3 p){
    vec3 q = toLocal_dodec(p);
    return hypDodDistance(q, coreRadius)*3.2;
}

float bound_dodec(vec3 p){
    vec3 q = toLocal_dodec(p);
    return hypDodBound(q, coreRadius)*3.2;
}

Material material_dodec(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //matte
    m.surface.diffuse = vec3(0.78, 0.74, 0.68);
    return m;
}

//--- coxcube -----------------------------------------------------------

const vec3 COXCUBE_P = vec3(3.0, 4.2, 0.0);

vec3 toLocal_coxcube(vec3 p){
    return (p - COXCUBE_P)/vec3(3.2);
}

float sdf_coxcube(vec3 p){
    vec3 q = toLocal_coxcube(p);
    return hypCoxCubeDistance(q, dihedral, coreRadius)*3.2;
}

float bound_coxcube(vec3 p){
    vec3 q = toLocal_coxcube(p);
    return hypCoxCubeBound(q, dihedral, coreRadius)*3.2;
}

Material material_coxcube(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //matte
    m.surface.diffuse = vec3(0.78, 0.74, 0.68);
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(7.0, 15.0, 11.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 3.0);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 3.0);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 155.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 11.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(15.0, 11.0, 28.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(15.0, 11.0, 28.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(15.0, 11.0, 28.0));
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
    gSDF[ID_DODEC] = sdf_dodec(p);
    gSDF[ID_COXCUBE] = sdf_coxcube(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_DODEC) return sdf_dodec(p);
    if(id == ID_COXCUBE) return sdf_coxcube(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_DODEC) return material_dodec(p, n);
    if(id == ID_COXCUBE) return material_coxcube(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_dodec = bound_dodec(p);
    d = min(d, (b_dodec > BOUND_MARGIN) ? b_dodec : sdf_dodec(p));
    float b_coxcube = bound_coxcube(p);
    d = min(d, (b_coxcube > BOUND_MARGIN) ? b_coxcube : sdf_coxcube(p));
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
    c = KEY_P; r = 3.0;
}
