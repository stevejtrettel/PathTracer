//--- library: glsl/shapes/dualNumbers.glsl ---
//-------------------------------------------------
// DUAL NUMBERS — for surfaces given by an equation
//
// a dual number is a vec4: (value, d/dx, d/dy, d/dz). doing arithmetic
// with them evaluates an equation and its gradient in one pass.
//
// vec4 +, -, and multiplying or dividing by a float already do the right
// thing; everything else is below. the code that uses these is generated
// from the formulas in glsl/shapes/varieties/ (js/scenegen/equations.js).
//-------------------------------------------------

vec4 tmul(vec4 a, vec4 b){
    return vec4(a.x*b.x, a.x*b.yzw + b.x*a.yzw);
}
vec4 tmul(vec4 a, vec4 b, vec4 c){ return tmul(a, tmul(b, c)); }
vec4 tmul(vec4 a, vec4 b, vec4 c, vec4 d){ return tmul(tmul(a, b), tmul(c, d)); }

vec4 tsqr(vec4 a){ return vec4(a.x*a.x, 2.0*a.x*a.yzw); }

vec4 tinv(vec4 a){ return vec4(1.0/a.x, -a.yzw/(a.x*a.x)); }

vec4 tdiv(vec4 a, vec4 b){
    return vec4(a.x/b.x, (b.x*a.yzw - a.x*b.yzw)/(b.x*b.x));
}

vec4 tsqrt(vec4 a){
    float r = sqrt(a.x);
    return vec4(r, 0.5*a.yzw/r);
}

vec4 texp(vec4 a){ return exp(a.x)*vec4(1.0, a.yzw); }
vec4 tsin(vec4 a){ return vec4(sin(a.x), cos(a.x)*a.yzw); }
vec4 tcos(vec4 a){ return vec4(cos(a.x), -sin(a.x)*a.yzw); }
vec4 ttan(vec4 a){ return vec4(tan(a.x), a.yzw/(cos(a.x)*cos(a.x))); }

//a real power. only for a positive value: use tsqr/tmul for whole powers
vec4 tpow(vec4 a, float p){ return pow(a.x, p - 1.0)*vec4(a.x, p*a.yzw); }


//--- The Distance Estimator -----
// Takes in a value and gradient length, approximated distance to zero level set:

float DE(float val, float gradLength){
    float k = 1.-1./(abs(val)+1.);
    float param = 5.0; // a free parameter we can set to change accuracy/speed (trial and error)
    float adjustedSpeed = gradLength+param*k+.001;

    //what would happen if it were linear, and we were headed right towards the max decrease?
    float dist = val/adjustedSpeed;
    return 0.4*dist;
}


//inverse stereographic projection of (x,y,z) onto the 3-sphere, in dual numbers
void invStereo(in vec4 x, in vec4 y, in vec4 z, out vec4 X, out vec4 Y, out vec4 Z, out vec4 W){
    vec4 denom = vec4(1.0, 0.0, 0.0, 0.0) + tsqr(x) + tsqr(y) + tsqr(z);
    vec4 wNum  = denom - vec4(2.0, 0.0, 0.0, 0.0);

    X = 2.*tdiv(x, denom);
    Y = 2.*tdiv(y, denom);
    Z = 2.*tdiv(z, denom);
    W = tdiv(wNum, denom);
}

//--- library: glsl/shapes/variety.glsl ---
//----------------------------------------------------------------------------
// Algebraic varieties
//
// A variety is written as an equation, in plain float GLSL (the formulas are
// in glsl/shapes/varieties/). The rest is derived:
//
//   1. the gradient    the generator writes code that computes the value and
//                      the gradient together, for each equation a scene uses
//   2. the distance    DE(value, |gradient|), a first-order estimate of the
//                      distance to the zero set (glsl/shapes/dualNumbers.glsl)
//   3. the extent      an optional clip restricts the visible part of the variety
//   4. the thickness   a level set is infinitely thin. Left alone it is a
//                      sheet; thickened with .shell(), it has an inside.
//----------------------------------------------------------------------------


// data.xyz is the gradient and data.w the value, both at the scaled point.
// `scale` is the variety's zoom. By the chain rule it multiplies the gradient,
// which keeps the distance in the object's own units.
float varietyDistance(vec4 data, float scale){
    return DE(data.w, length(data.xyz)*scale);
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

const int ID_GYROID = 0;
const int ID_KEY = 1;
const int ID_ROOM = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];

vec4 gyroid(vec4 x, vec4 y, vec4 z){
    return tmul(tsin(x), tcos(y)) + tmul(tsin(y), tcos(z)) + tmul(tsin(z), tcos(x));
}

//--- gyroid ------------------------------------------------------------

const vec3 GYROID_P = vec3(0.0, 1.75, 0.0);

vec4 data_gyroid(vec3 p){
    vec4 x = vec4(p.x, 1.0, 0.0, 0.0);
    vec4 y = vec4(p.y, 0.0, 1.0, 0.0);
    vec4 z = vec4(p.z, 0.0, 0.0, 1.0);
    vec4 v = gyroid(x, y, z);
    return v.yzwx;
}

float sdf_gyroid(vec3 p){
    vec3 q = p - GYROID_P;
    float d = varietyDistance(data_gyroid(gyroidScale*q), gyroidScale);
    float d2 = abs(d - (thickness - thickness)*0.5) - (thickness + thickness)*0.5;
    float d3 = boxDistance(q, vec3(1.5));
    return smax(d2, d3 - 0.08, 0.06);
}

float bound_gyroid(vec3 p){
    vec3 q = p - GYROID_P;
    float d = varietyDistance(data_gyroid(gyroidScale*q), gyroidScale);
    float d2 = d - thickness;
    float d3 = boxDistance(q, vec3(1.5));
    return max(d2, d3 - 0.08);
}

Material material_gyroid(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surf.transmit   = 1.0;
    m.interior.ior    = ior;
    m.interior.absorb = absorbFor(vec3(0.82, 0.94, 0.92), 1.5);
    return m;
}

//--- key ---------------------------------------------------------------

const vec3 KEY_P = vec3(-7.0, 9.0, 5.0);

float sdf_key(vec3 p){
    vec3 q = p - KEY_P;
    return sphereDistance(q, 1.4);
}

float trace_key(Ray ray){
    return sphereTrace(ray, KEY_P, 1.4);
}

Material material_key(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surf.emit = 180.0*vec3(1.0, 0.96, 0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 6.5, -2.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(14.0, 6.5, 16.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(14.0, 6.5, 16.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(14.0, 6.5, 16.0));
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

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_GYROID] = sdf_gyroid(p);
    gSDF[ID_KEY] = sdf_key(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_GYROID) return sdf_gyroid(p);
    if(id == ID_KEY) return sdf_key(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_GYROID) return material_gyroid(p, n);
    if(id == ID_KEY) return material_key(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_gyroid = bound_gyroid(p);
    d = min(d, (b_gyroid > BOUND_MARGIN) ? b_gyroid : sdf_gyroid(p));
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
    c = KEY_P; r = 1.4;
}
