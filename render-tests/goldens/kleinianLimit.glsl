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
const int ID_KLEIN = 0;
const int ID_LIGHT = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];


//--- klein -------------------------------------------------------------

const vec3 KLEIN_P = vec3(0.0, 0.0, -3.0);

float sdf_klein(vec3 p){
    vec3 q = p - KLEIN_P;
    return kleinianDistance(q, kleinR, kleinI, detail, vec3(0.0), vec2(-0.8089, 0.68), vec3(0.0, 1.0, 1.0), 0.8, 1.0, 0.45, 0.275);
}

Material material_klein(vec3 p, inout Vector n){
    Material m = defaultMaterial();  //subsurface
    m.surf.roughness            = 0.04;
    m.surf.transmit             = 1.0;
    m.interior.ior              = 1.5;
    m.interior.absorb           = vec3(2.8, 1.75, 0.35);
    m.interior.mfp              = 0.5*sssDensity;
    m.interior.blur             = sssScatter;
    m.interior.scatterAtSurface = sssScatter;
    return m;
}


//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-7.0, 8.0, 2.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return sphereDistance(q, 1.0);
}

float trace_light(Vector tv){
    return sphereTrace(tv, LIGHT_P, 1.0);
}

Material material_light(vec3 p, inout Vector n){
    Material m = defaultMaterial();  //light
    m.surf.emit = 100.0*vec3(0.9);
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
    gSDF[ID_KLEIN] = sdf_klein(p);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_KLEIN){ return sdf_klein(p); }
    if(id == ID_LIGHT){ return sdf_light(p); }
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_KLEIN){ return material_klein(p, n); }
    if(id == ID_LIGHT){ return material_light(p, n); }
    return material_room(p, n);
}

bool insideOf(int id, vec3 p){
    if(id == ID_KLEIN){ return sdf_klein(p) < 0.0; }
    if(id == ID_LIGHT){ return sdf_light(p) < 0.0; }
    if(id == ID_ROOM){ return sdf_room(p) < 0.0; }
    return false;
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;
    d = min(d, sdf_klein(p));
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
