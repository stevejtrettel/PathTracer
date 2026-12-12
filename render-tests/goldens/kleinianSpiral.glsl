//--- library: glsl/shapes/fractals/kleinian.glsl ---
//----------------------------------------------------------------------------
// kleinian: the limit set of a Kleinian group, by the box-fold distance
// estimate of Jos Leys and Knighty. (kleinR, kleinI) are the group's
// generators. `box`, `inversionCenter`, `inversionRadius`, `size` and `fold`
// say which Kleinian box they act in; the named boxes are in
// js/presets/fractals.js. `offset` picks the slice that sits at the origin.
//
// docs/kleinian-limit-sets.md says what this draws.
//
// Has an orbit trap for colouring, the min of z over the orbit: a material
// may read `orbitTrapData` (docs/shape-data.md).
//----------------------------------------------------------------------------


vec2 klein_wrap(vec2 x, vec2 a, vec2 s){
    x -= s;
    return (x - a*floor(x/a)) + s;
}

//the estimate. a = R and b = I are the generators. Also fills the orbit trap.
float klein_de(vec3 z, float R, float I, int iter, vec3 offset,
               vec2 box, vec3 invCenter, float invRadius, float size, float fold,
               out vec3 trap){
    z /= size;
    z += offset;

    vec3 lz = z + vec3(1.0), llz = z + vec3(-1.0);

    //sphere inversion
    z -= invCenter;
    float d  = length(z);
    float d2 = d*d;
    z = (invRadius*invRadius/d2)*z;
    z += invCenter;

    float DF = 1.0;
    float a = R, b = I;
    float f = fold*sign(b);
    trap = vec3(1e4);

    for(int i = 0; i < iter; i++){
        z.x += b/a*z.y;
        z.xz = klein_wrap(z.xz, 2.0*box, -box);
        z.x -= b/a*z.y;

        //fold across the separation line
        if(z.y >= a*0.5 + f*(2.0*a-1.95)/4.0 * sign(z.x + b*0.5)
                        * (1.0 - exp(-(7.2-(1.95-a)*15.0)*abs(z.x + b*0.5)))){
            z = vec3(-b, a, 0.0) - z;
        }

        float ir = 1.0/dot(z, z);          //the Möbius generator
        z *= -ir;
        z.x = -b - z.x;
        z.y =  a + z.y;
        DF *= ir;

        trap = min(trap, z);

        if(dot(z-llz, z-llz) < 1e-5) break;   //stop on a 2-cycle
        llz = lz; lz = z;
    }

    float y  = min(z.y, a - z.y);
    float DE = min(y, 0.24)/max(DF, 1.0);
    //undo the sphere inversion: a distance D in the inverted space is
    //D*d²/(R² + d*D) in the original. For R < 1 this uses R in place of R²,
    //which is smaller and so safe, and is what each box's fudge was tuned to.
    DE = DE * d2 / (invRadius*max(invRadius, 1.0) + d*DE);
    return size * DE;
}


// p is in the fractal's own coordinates. The estimate is too large near the
// thin surface, so the march steps by `fudge` times it. Each box needs its
// own value, chosen by eye.
float kleinianDistance(vec3 p, float kleinR, float kleinI, int iterations, vec3 offset,
                       vec2 box, vec3 inversionCenter, float inversionRadius,
                       float size, float fold, float fudge){
    vec3 trap;
    return fudge * klein_de(p, kleinR, kleinI, iterations, offset,
                            box, inversionCenter, inversionRadius, size, fold, trap);
}

// the orbit trap: the min of z over the orbit
vec3 kleinianOrbitTrapData(vec3 q, float kleinR, float kleinI, int iterations, vec3 offset,
                           vec2 box, vec3 inversionCenter, float inversionRadius,
                           float size, float fold){
    vec3 trap;
    klein_de(q, kleinR, kleinI, iterations, offset,
             box, inversionCenter, inversionRadius, size, fold, trap);
    return trap;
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

const int ID_SPIRAL = 0;
const int ID_KEY = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

//--- spiral ------------------------------------------------------------

const vec3 SPIRAL_P = vec3(0.0, 1.2, 0.0);

float sdf_spiral(vec3 p){
    vec3 q = p - SPIRAL_P;
    float d = kleinianDistance(q, 1.965295, 0.0182628, detail, vec3(0.0), vec2(0.7071), vec3(invCenter, 0.0), invRadius, 1.0, 1.0, fudge);
    vec3 q2 = q - vec3(0.6, 0.8, -0.7);
    return max(d, boxDistance(q2, vec3(0.8, 0.7, 0.8)));
}

float bound_spiral(vec3 p){
    vec3 q = p - SPIRAL_P;
    vec3 q2 = q - vec3(0.6, 0.8, -0.7);
    return boxDistance(q2, vec3(0.8, 0.7, 0.8));
}

Material material_spiral(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.62, 0.58, 0.52);
    m.surface.roughness = 0.0625;
    m.surface.gloss     = 0.15;
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(-8.0, 9.0, 6.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return ballDistance(q, 2.0);
}

float trace_key(Ray ray){
    return ballTrace(ray, KEY_P, 2.0);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 400.0*vec3(0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 6.0, -4.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(16.0, 8.0, 18.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(16.0, 8.0, 18.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(16.0, 8.0, 18.0));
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
    gSDF[ID_SPIRAL] = sdf_spiral(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_SPIRAL) return sdf_spiral(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_SPIRAL) return material_spiral(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_spiral = bound_spiral(p);
    d = min(d, (b_spiral > BOUND_MARGIN) ? b_spiral : sdf_spiral(p));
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
    c = KEY_P; r = 2.0;
}
