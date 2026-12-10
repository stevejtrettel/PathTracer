//--- library: glsl/shapes/models/pint.glsl ---
//----------------------------------------------------------------------------
// pint: a pint glass. An outer cone, with a slightly raised inner cone
// removed to leave the cavity.
//
// pintDistance is the glass. pintCavity is the inside, for a drink.
//----------------------------------------------------------------------------


//the inner cone, which is the surface of the cavity
float pint_inner(vec3 p, float height, float base, float flare, float thickness){
    vec3 pIn = p - vec3(0.0, 2.0*thickness + 0.4, 0.0);
    return coneDistance(pIn, height + 0.2, base - thickness, flare*(base - thickness));
}


// p is in the pint's own coordinates, with the origin at the centre. The
// glass: the outer cone with the inner cone removed.
float pintDistance(vec3 p, float height, float base, float flare, float thickness){
    float outerWall = coneDistance(p, height, base, flare*base) - 0.1;
    return smax(outerWall, -pint_inner(p, height, base, flare, thickness), 0.1);
}


// the cavity
float pintCavity(vec3 p, float height, float base, float flare, float thickness){
    return pint_inner(p, height, base, flare, thickness);
}


// a bounding cylinder over the cone
float pintBound(vec3 p, float height, float base, float flare){
    return cylinderSlab(p, max(base, flare*base) + 0.3, height + 1.0);
}


// the pint with a drink in it, up to the height `level`. Two regions from one
// call: the liquid is the cavity, cut off at the waterline.
void filledPintDistance(vec3 p, float height, float base, float flare, float thickness, float level,
                        out float glass, out float liquid){
    glass  = pintDistance(p, height, base, flare, thickness);
    liquid = max(pintCavity(p, height, base, flare, thickness), p.y - level);
}

float filledPintBound(vec3 p, float height, float base, float flare){
    return pintBound(p, height, base, flare);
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
const int ID_BEER_GLASS = 0;
const int ID_BEER_LIQUID = 1;
const int ID_LIGHT = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];


float foam(vec3 q){
    return exp(-pow(abs((q.y - 1.53846154)/0.4), 5.0));
}


//--- beer --------------------------------------------------------------

const vec3 BEER_P = vec3(-1.0, 1.3, -2.0);

void sdf_beer(vec3 p, out float beer_glass, out float beer_liquid){
    vec3 q = p - BEER_P;
    filledPintDistance(q, 2.0, 0.75, 1.5, 0.01, 1.53846154, beer_glass, beer_liquid);
}

float sdf_beer_glass(vec3 p){ float beer_glass, beer_liquid; sdf_beer(p, beer_glass, beer_liquid); return beer_glass; }
float sdf_beer_liquid(vec3 p){ float beer_glass, beer_liquid; sdf_beer(p, beer_glass, beer_liquid); return beer_liquid; }

float bound_beer(vec3 p){
    vec3 q = p - BEER_P;
    return filledPintBound(q, 2.0, 0.75, 1.5);
}

Material material_beer_glass(vec3 p, inout Vector n){
    Material m = defaultMaterial();  //glass
    m.surf.transmit   = 1.0;
    m.interior.ior    = 1.5;
    m.interior.absorb = 0.2*vec3(0.3, 0.05, 0.2);
    return m;
}

Material material_beer_liquid(vec3 p, inout Vector n){
    vec3 q = p - BEER_P;
    Material m = defaultMaterial();  //subsurface
    m.surf.roughness            = 0.6*foam(q);
    m.surf.transmit             = 1.0;
    m.interior.ior              = 1.2;
    m.interior.absorb           = 2.5*vec3(0.03, 0.15, 0.9);
    m.interior.mfp              = 0.1*(1.0 + 3.0*exp(-pow(abs((q.y - 1.53846154)/0.4), 10.0)));
    m.interior.blur             = foam(q);
    m.interior.scatterAtSurface = foam(q);
    return m;
}


//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-8.0, 3.0, 0.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return sphereDistance(q, 1.0);
}

float trace_light(Vector tv){
    return sphereTrace(tv, LIGHT_P, 1.0);
}

Material material_light(vec3 p, inout Vector n){
    Material m = defaultMaterial();  //light
    m.surf.emit = 150.0*vec3(0.9);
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

float trace_room(Vector tv){
    return roomTrace(tv, ROOM_P, vec3(14.25, 7.5, 15.0));
}

Material material_room(vec3 p, inout Vector n){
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


//--- the lists ---------------------------------------------------------

void sdfAll(vec3 p){
    sdf_beer(p, gSDF[ID_BEER_GLASS], gSDF[ID_BEER_LIQUID]);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_BEER_GLASS){ return sdf_beer_glass(p); }
    if(id == ID_BEER_LIQUID){ return sdf_beer_liquid(p); }
    if(id == ID_LIGHT){ return sdf_light(p); }
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_BEER_GLASS){ return material_beer_glass(p, n); }
    if(id == ID_BEER_LIQUID){ return material_beer_liquid(p, n); }
    if(id == ID_LIGHT){ return material_light(p, n); }
    return material_room(p, n);
}

bool insideOf(int id, vec3 p){
    if(id == ID_BEER_GLASS){ return sdf_beer_glass(p) < 0.0; }
    if(id == ID_BEER_LIQUID){ return sdf_beer_liquid(p) < 0.0; }
    if(id == ID_LIGHT){ return sdf_light(p) < 0.0; }
    if(id == ID_ROOM){ return sdf_room(p) < 0.0; }
    return false;
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;
    float b_beer = bound_beer(p);
    if(b_beer > BOUND_MARGIN){ d = min(d, b_beer); }
    else{
        float beer_glass, beer_liquid;
        sdf_beer(p, beer_glass, beer_liquid);
        d = min(d, min(beer_glass, beer_liquid));
    }
    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_light(tv));
    d = min(d, trace_room(tv));
    return d;
}

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LIGHT_P; r = 1.0;
}
