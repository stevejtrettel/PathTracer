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
//   3. the extent      the zero set is unbounded, so it is clipped to a shape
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

const int ID_VEIL = 0;
const int ID_MARBLE = 1;
const int ID_LAMP = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

vec4 enneper(vec4 x, vec4 y, vec4 z){
    vec4 x2 = tmul(x, x);
    vec4 y2 = tmul(y, y);
    vec4 z2 = tmul(z, z);
    vec4 z3 = tmul(z2, z);
    vec4 term1 = 0.5*(y2 - x2) + 2.0/9.0*z3 + 2.0/3.0*z;
    vec4 term2 = 0.25*(y2 - x2) - tmul(0.25*z, x2 + y2 + 8.0/9.0*z2) + 2.0/9.0*z;
    return tmul(tmul(-term1, term1), term1) + tmul(tmul(6.0*z, term2), term2);
}

//--- veil --------------------------------------------------------------

const vec3 VEIL_P = vec3(0.0, 1.5, 0.0);

vec4 data_veil(vec3 p){
    vec4 x = vec4(p.x, 1.0, 0.0, 0.0);
    vec4 y = vec4(p.y, 0.0, 1.0, 0.0);
    vec4 z = vec4(p.z, 0.0, 0.0, 1.0);
    vec4 v = enneper(x, y, z);
    return v.yzwx;
}

float sdf_veil(vec3 p){
    vec3 q = p - VEIL_P;
    float d = varietyDistance(data_veil(veilScale*q), veilScale);
    return smax(d, sphereDistance(q, 1.15), 0.04);
}

float march_veil(vec3 p){
    vec3 q = p - VEIL_P;
    float d = varietyDistance(data_veil(veilScale*q), veilScale);
    return max(abs(d), sphereDistance(q, 1.15));
}

float bound_veil(vec3 p){
    vec3 q = p - VEIL_P;
    return sphereDistance(q, 1.15);
}

Material material_veil(vec3 p, inout vec3 n, bool front){
    if(front){
        Material m = defaultMaterial();  //gloss
        m.surf.diffuse   = frontColor;
        m.surf.roughness = 0.04;
        m.surf.gloss     = veilGloss;
        return m;
    }
    Material m = defaultMaterial();  //gloss
    m.surf.diffuse   = backColor;
    m.surf.roughness = 0.04;
    m.surf.gloss     = veilGloss;
    return m;
}

//--- marble ------------------------------------------------------------

const vec3 MARBLE_P = vec3(0.0, 1.5, 0.0);

float sdf_marble(vec3 p){
    vec3 q = p - MARBLE_P;
    return sphereDistance(q, 1.25);
}

float trace_marble(Ray ray){
    return sphereTrace(ray, MARBLE_P, 1.25);
}

Material material_marble(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //glass
    m.surf.transmit   = 1.0;
    m.interior.ior    = 1.5;
    m.interior.absorb = absorbFor(vec3(0.78, 0.86, 0.95), 2.5);
    return m;
}

//--- lamp --------------------------------------------------------------

const vec3 LAMP_P = vec3(-4.0, 8.5, 5.0);

float sdf_lamp(vec3 p){
    vec3 q = p - LAMP_P;
    return sphereDistance(q, 1.4);
}

float trace_lamp(Ray ray){
    return sphereTrace(ray, LAMP_P, 1.4);
}

Material material_lamp(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surf.emit = lampPower*vec3(1.0, 0.95, 0.88);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 6.0, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(10.0, 6.0, 10.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(10.0, 6.0, 10.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(10.0, 6.0, 10.0));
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
    gSDF[ID_VEIL] = march_veil(p);
    gSDF[ID_MARBLE] = sdf_marble(p);
    gSDF[ID_LAMP] = sdf_lamp(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_VEIL) return sdf_veil(p);
    if(id == ID_MARBLE) return sdf_marble(p);
    if(id == ID_LAMP) return sdf_lamp(p);
    return sdf_room(p);
}

bool isSheet(int id){ return id == ID_VEIL; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_VEIL) return material_veil(p, n, front);
    if(id == ID_MARBLE) return material_marble(p, n);
    if(id == ID_LAMP) return material_lamp(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_veil = bound_veil(p);
    d = min(d, (b_veil > BOUND_MARGIN) ? b_veil : march_veil(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_marble(ray));
    d = min(d, trace_lamp(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LAMP_P; r = 1.4;
}
