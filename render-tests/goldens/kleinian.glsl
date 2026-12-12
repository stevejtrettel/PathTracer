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

vec3 trapColor(vec3 trap){
    float t = clamp(0.5 + 0.5*trap.y, 0.0, 1.0);
    return 0.5 + 0.5*cos(6.2831*(t + vec3(0.0, 0.33, 0.67)));
}

//--- Objects, inner to outer -------------------------------------------

const int ID_KLEIN = 0;
const int ID_LIGHT = 1;

const int N_OBJ = 2;
float gSDF[N_OBJ];

//--- klein -------------------------------------------------------------

float sdf_klein(vec3 p){
    vec3 q = p;
    return kleinianDistance(q, kleinR, kleinI, detail, vec3(0.9, 0.8, 0.0), vec2(1.0), vec3(1.0, 0.96, 0.0), 0.8, 1.1, 1.0, 0.8);
}

Material material_klein(vec3 p, inout vec3 n){
    vec3 q = p;
    vec3 orbitTrapData = kleinianOrbitTrapData(q, kleinR, kleinI, detail, vec3(0.9, 0.8, 0.0), vec2(1.0), vec3(1.0, 0.96, 0.0), 0.8, 1.1, 1.0);
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = trapColor(orbitTrapData);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.15;
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(6.0, 6.0, -4.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 0.9);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 0.9);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 26.0*vec3(1.0, 0.92, 0.8);
    return m;
}

//--- Object lookup -----------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_KLEIN] = sdf_klein(p);
    gSDF[ID_LIGHT] = sdf_light(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_KLEIN) return sdf_klein(p);
    return sdf_light(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_KLEIN) return material_klein(p, n);
    return material_light(p, n);
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    float d = maxDist;
    d = min(d, sdf_klein(p));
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
    c = LIGHT_P; r = 0.9;
}
