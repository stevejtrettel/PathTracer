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

const int ID_CHART = 0;
const int ID_COVER = 1;
const int ID_LAMP = 2;
const int ID_ROOM = 3;

const int N_OBJ = 4;
float gSDF[N_OBJ];

vec4 kummer(vec4 x, vec4 y, vec4 z, vec4 w, float muSqr){
    float lambda = (3.0*muSqr - 1.0)/(3.0 - muSqr);
    float s2 = sqrt(2.0);
    vec4 p = z - w + x*s2;
    vec4 q = z - w - x*s2;
    vec4 r = z + w + y*s2;
    vec4 s = z + w - y*s2;
    vec4 fmu = tmul(x, x) + tmul(y, y) + tmul(z, z) - tmul(muSqr*w, w);
    return tmul(fmu, fmu) - tmul(tmul(tmul(lambda*p, q), r), s);
}

//--- chart -------------------------------------------------------------

const vec3 CHART_P = vec3(-2.2, 1.9, -1.2);

vec4 data_chart(vec3 p){
    vec4 x = vec4(p.x, 1.0, 0.0, 0.0);
    vec4 y = vec4(p.y, 0.0, 1.0, 0.0);
    vec4 z = vec4(p.z, 0.0, 0.0, 1.0);
    vec4 w = vec4(1.0, 0.0, 0.0, 0.0);  //the affine patch: w = 1
    vec4 v = kummer(x, y, z, w, 1.5);
    return v.yzwx;
}

float sdf_chart(vec3 p){
    vec3 q = p - CHART_P;
    float d = varietyDistance(data_chart(kummerScale*q), kummerScale);
    float d2 = abs(d - (shellOut - shellIn)*0.5) - (shellIn + shellOut)*0.5;
    return smax(d2, sphereDistance(q, 1.9), 0.06);
}

float bound_chart(vec3 p){
    vec3 q = p - CHART_P;
    float d = varietyDistance(data_chart(kummerScale*q), kummerScale);
    float d2 = d - shellOut;
    return max(d2, sphereDistance(q, 1.9));
}

Material material_chart(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surf.diffuse   = vec3(0.72, 0.62, 0.48);
    m.surf.roughness = 0.16;
    m.surf.gloss     = 0.04;
    return m;
}

//--- cover -------------------------------------------------------------

const vec3 COVER_P = vec3(2.2, 1.9, -1.2);

vec4 data_cover(vec3 p){
    vec4 x, y, z, w;
    invStereo(vec4(p.x, 1.0, 0.0, 0.0),
              vec4(p.y, 0.0, 1.0, 0.0),
              vec4(p.z, 0.0, 0.0, 1.0), x, y, z, w);
    vec4 v = kummer(x, y, z, w, 1.5);
    return v.yzwx;
}

float sdf_cover(vec3 p){
    vec3 q = p - COVER_P;
    float d = varietyDistance(data_cover(kummerScale*q), kummerScale);
    float d2 = abs(d - (shellOut - shellIn)*0.5) - (shellIn + shellOut)*0.5;
    return smax(d2, sphereDistance(q, 1.9), 0.06);
}

float bound_cover(vec3 p){
    vec3 q = p - COVER_P;
    float d = varietyDistance(data_cover(kummerScale*q), kummerScale);
    float d2 = d - shellOut;
    return max(d2, sphereDistance(q, 1.9));
}

Material material_cover(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //gloss
    m.surf.diffuse   = vec3(0.72, 0.62, 0.48);
    m.surf.roughness = 0.16;
    m.surf.gloss     = 0.04;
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
    gSDF[ID_CHART] = sdf_chart(p);
    gSDF[ID_COVER] = sdf_cover(p);
    gSDF[ID_LAMP] = sdf_lamp(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_CHART) return sdf_chart(p);
    if(id == ID_COVER) return sdf_cover(p);
    if(id == ID_LAMP) return sdf_lamp(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_CHART) return material_chart(p, n);
    if(id == ID_COVER) return material_cover(p, n);
    if(id == ID_LAMP) return material_lamp(p, n);
    return material_room(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    float b_chart = bound_chart(p);
    d = min(d, (b_chart > BOUND_MARGIN) ? b_chart : sdf_chart(p));
    float b_cover = bound_cover(p);
    d = min(d, (b_cover > BOUND_MARGIN) ? b_cover : sdf_cover(p));
    return d;
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_lamp(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LAMP_P; r = 1.4;
}
