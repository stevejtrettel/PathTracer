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

const int ID_MARBLE = 0;
const int ID_WOOD = 1;
const int ID_GRANITE = 2;
const int ID_LAPIS = 3;
const int ID_AGATE = 4;
const int ID_DAMASCUS = 5;
const int ID_RUST = 6;
const int ID_PATINA = 7;
const int ID_LAVA = 8;
const int ID_SMUDGE = 9;
const int ID_DUST = 10;
const int ID_SNOW = 11;
const int ID_LICHEN = 12;
const int ID_PLANET = 13;
const int ID_LIGHT = 14;
const int ID_ROOM = 15;

const int N_OBJ = 16;
float gSDF[N_OBJ];

//--- marble ------------------------------------------------------------

const vec3 MARBLE_P = vec3(-6.0, 7.2, 0.0);

float sdf_marble(vec3 p){
    vec3 q = p - MARBLE_P;
    return ballDistance(q, 1.2);
}

float trace_marble(Ray ray){
    return ballTrace(ray, MARBLE_P, 1.2);
}

Material material_marble(vec3 p, inout vec3 n){
    vec3 q = p - MARBLE_P;
    Material m = defaultMaterial();  //marbleField
    m.surface.diffuse   = mix(vec3(0.93, 0.90, 0.85), vec3(0.25, 0.30, 0.42), veins(q, 3.5, 4.0));
    m.surface.roughness = sq(mix(0.02, 0.4, veins(q, 3.5, 4.0)));
    m.surface.gloss     = polish*(1.0 - 0.7*veins(q, 3.5, 4.0));
    return m;
}

//--- wood --------------------------------------------------------------

const vec3 WOOD_P = vec3(-3.0, 7.2, 0.0);

float sdf_wood(vec3 p){
    vec3 q = p - WOOD_P;
    return ballDistance(q, 1.2);
}

float trace_wood(Ray ray){
    return ballTrace(ray, WOOD_P, 1.2);
}

Material material_wood(vec3 p, inout vec3 n){
    vec3 q = p - WOOD_P;
    Material m = defaultMaterial();  //woodField
    m.surface.diffuse   = vec3(0.58, 0.34, 0.18)*mix(1.0, 0.55, rings(q + vec3(1.4, 0.0, 0.5), 2.5, 4.0));
    m.surface.roughness = sq(mix(0.15, 0.35, rings(q + vec3(1.4, 0.0, 0.5), 2.5, 4.0)));
    m.surface.gloss     = 0.06;
    return m;
}

//--- granite -----------------------------------------------------------

const vec3 GRANITE_P = vec3(0.0, 7.2, 0.0);

float sdf_granite(vec3 p){
    vec3 q = p - GRANITE_P;
    return ballDistance(q, 1.2);
}

float trace_granite(Ray ray){
    return ballTrace(ray, GRANITE_P, 1.2);
}

Material material_granite(vec3 p, inout vec3 n){
    vec3 q = p - GRANITE_P;
    Material m = defaultMaterial();  //graniteField
    m.surface.diffuse   = mix(mix(vec3(0.55, 0.53, 0.50), vec3(0.34, 0.33, 0.36), fbm(6.0*q)), vec3(0.10), 0.8*speckle(q, 24.0, 0.3));
    m.surface.roughness = 0.0144;
    m.surface.gloss     = 0.15;
    return m;
}

//--- lapis -------------------------------------------------------------

const vec3 LAPIS_P = vec3(3.0, 7.2, 0.0);

float sdf_lapis(vec3 p){
    vec3 q = p - LAPIS_P;
    return ballDistance(q, 1.2);
}

float trace_lapis(Ray ray){
    return ballTrace(ray, LAPIS_P, 1.2);
}

Material material_lapis(vec3 p, inout vec3 n){
    vec3 q = p - LAPIS_P;
    if(randomFloat() < 0.8*speckle(q, 14.0, 0.12)){
        Material m = defaultMaterial();  //metal
        m.surface.diffuse   = vec3(1.0, 0.766, 0.336);
        m.surface.specular  = vec3(1.0, 0.766, 0.336);
        m.surface.roughness = 0.09;
        m.surface.gloss     = 1.0;
        return m;
    }
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = mix(vec3(0.06, 0.12, 0.42), vec3(0.10, 0.20, 0.55), fbm(5.0*q));
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.15;
    return m;
}

//--- agate -------------------------------------------------------------

const vec3 AGATE_P = vec3(6.0, 7.2, 0.0);

float sdf_agate(vec3 p){
    vec3 q = p - AGATE_P;
    return ballDistance(q, 1.2);
}

float trace_agate(Ray ray){
    return ballTrace(ray, AGATE_P, 1.2);
}

Material material_agate(vec3 p, inout vec3 n){
    vec3 q = p - AGATE_P;
    Material m = defaultMaterial();  //agateField
    m.surface.roughness   = 0.0025;
    m.surface.transmit    = 1.0;
    m.medium.ior          = 1.5;
    m.medium.absorb       = absorbFor(mix(vec3(0.75, 0.45, 0.28), vec3(0.92, 0.86, 0.78), rings(fieldWarp(q, 0.6) + vec3(0.9, 0.0, 0.4), 3.5, 2.0)), 0.35);
    m.medium.meanFreePath = 0.08;
    m.medium.scatter      = 1.0;
    return m;
}

//--- damascus ----------------------------------------------------------

const vec3 DAMASCUS_P = vec3(-6.0, 4.2, 0.0);

float sdf_damascus(vec3 p){
    vec3 q = p - DAMASCUS_P;
    return ballDistance(q, 1.2);
}

float trace_damascus(Ray ray){
    return ballTrace(ray, DAMASCUS_P, 1.2);
}

Material material_damascus(vec3 p, inout vec3 n){
    vec3 q = p - DAMASCUS_P;
    Material m = defaultMaterial();  //damascusField
    m.surface.diffuse   = mix(vec3(0.35, 0.36, 0.38), vec3(0.62, 0.63, 0.66), damascusBands(q));
    m.surface.specular  = mix(vec3(0.35, 0.36, 0.38), vec3(0.62, 0.63, 0.66), damascusBands(q));
    m.surface.roughness = sq(mix(0.12, 0.3, damascusBands(q)));
    m.surface.gloss     = 1.0;
    return m;
}

//--- rust --------------------------------------------------------------

const vec3 RUST_P = vec3(-3.0, 4.2, 0.0);

float sdf_rust(vec3 p){
    vec3 q = p - RUST_P;
    return ballDistance(q, 1.2);
}

float trace_rust(Ray ray){
    return ballTrace(ray, RUST_P, 1.2);
}

Material material_rust(vec3 p, inout vec3 n){
    vec3 q = p - RUST_P;
    if(randomFloat() < patches(q, 4.0, weathering)){
        Material m = defaultMaterial();  //gloss
        m.surface.diffuse   = mix(vec3(0.58, 0.26, 0.09), vec3(0.32, 0.13, 0.05), fbm(9.0*q));
        m.surface.roughness = 0.36;
        m.surface.gloss     = 0.02;
        return m;
    }
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(1.0, 0.766, 0.336);
    m.surface.specular  = vec3(1.0, 0.766, 0.336);
    m.surface.roughness = 0.04;
    m.surface.gloss     = 1.0;
    return m;
}

//--- patina ------------------------------------------------------------

const vec3 PATINA_P = vec3(0.0, 4.2, 0.0);

float sdf_patina(vec3 p){
    vec3 q = p - PATINA_P;
    return ballDistance(q, 1.2);
}

float trace_patina(Ray ray){
    return ballTrace(ray, PATINA_P, 1.2);
}

Material material_patina(vec3 p, inout vec3 n){
    vec3 q = p - PATINA_P;
    if(randomFloat() < patches(q + vec3(3.7), 4.5, weathering)){
        Material m = defaultMaterial();  //gloss
        m.surface.diffuse   = mix(vec3(0.32, 0.72, 0.58), vec3(0.19, 0.52, 0.44), fbm(7.0*q));
        m.surface.roughness = 0.25;
        m.surface.gloss     = 0.03;
        return m;
    }
    Material m = defaultMaterial();  //metal
    m.surface.diffuse   = vec3(0.955, 0.637, 0.538);
    m.surface.specular  = vec3(0.955, 0.637, 0.538);
    m.surface.roughness = 0.04;
    m.surface.gloss     = 1.0;
    return m;
}

//--- lava --------------------------------------------------------------

const vec3 LAVA_P = vec3(3.0, 4.2, 0.0);

float sdf_lava(vec3 p){
    vec3 q = p - LAVA_P;
    return ballDistance(q, 1.2);
}

float trace_lava(Ray ray){
    return ballTrace(ray, LAVA_P, 1.2);
}

Material material_lava(vec3 p, inout vec3 n){
    vec3 q = p - LAVA_P;
    Material m = defaultMaterial();  //lavaField
    m.surface.diffuse   = vec3(0.09, 0.08, 0.08);
    m.surface.emit      = heat*smoothstep(0.25, 0.05, worleyEdge(q, 3.0))*mix(vec3(1.0, 0.15, 0.0), vec3(1.0, 0.55, 0.05), fbm(6.0*q));
    m.surface.roughness = 0.25;
    m.surface.gloss     = 0.03;
    return m;
}

//--- smudge ------------------------------------------------------------

const vec3 SMUDGE_P = vec3(6.0, 4.2, 0.0);

float sdf_smudge(vec3 p){
    vec3 q = p - SMUDGE_P;
    return ballDistance(q, 1.2);
}

float trace_smudge(Ray ray){
    return ballTrace(ray, SMUDGE_P, 1.2);
}

Material material_smudge(vec3 p, inout vec3 n){
    vec3 q = p - SMUDGE_P;
    Material m = defaultMaterial();  //smudgeField
    m.surface.roughness = sq(0.35*patches(q, 6.0, 0.35));
    m.surface.transmit  = 1.0;
    m.medium.ior        = 1.5;
    m.medium.absorb     = vec3(0.0);
    return m;
}

//--- dust --------------------------------------------------------------

const vec3 DUST_P = vec3(-6.0, 1.2, 0.0);

float sdf_dust(vec3 p){
    vec3 q = p - DUST_P;
    return ballDistance(q, 1.2);
}

float trace_dust(Ray ray){
    return ballTrace(ray, DUST_P, 1.2);
}

Material material_dust(vec3 p, inout vec3 n){
    vec3 q = p - DUST_P;
    if(randomFloat() < settle*drainage(q, 1.0, -1.0)){
        Material m = defaultMaterial();  //matte
        m.surface.diffuse = vec3(0.52, 0.48, 0.42);
        return m;
    }
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.6, 0.1, 0.1);
    m.surface.roughness = 0.01;
    m.surface.gloss     = 0.3;
    return m;
}

//--- snow --------------------------------------------------------------

const vec3 SNOW_P = vec3(-3.0, 1.2, 0.0);

float sdf_snow(vec3 p){
    vec3 q = p - SNOW_P;
    return ballDistance(q, 1.2);
}

float trace_snow(Ray ray){
    return ballTrace(ray, SNOW_P, 1.2);
}

Material material_snow(vec3 p, inout vec3 n){
    vec3 q = p - SNOW_P;
    if(randomFloat() < settle*drainage(q, 0.9, -0.3)){
        Material m = defaultMaterial();  //subsurface
        m.surface.transmit    = 1.0;
        m.medium.ior          = 1.5;
        m.medium.absorb       = absorbFor(vec3(0.94, 0.92, 0.87), 0.5);
        m.medium.meanFreePath = 0.02;
        m.medium.scatter      = 1.0;
        return m;
    }
    Material m = defaultMaterial();  //matte
    m.surface.diffuse = vec3(0.15, 0.25, 0.5);
    return m;
}

//--- lichen ------------------------------------------------------------

const vec3 LICHEN_P = vec3(0.0, 1.2, 0.0);

float sdf_lichen(vec3 p){
    vec3 q = p - LICHEN_P;
    return ballDistance(q, 1.2);
}

float trace_lichen(Ray ray){
    return ballTrace(ray, LICHEN_P, 1.2);
}

Material material_lichen(vec3 p, inout vec3 n){
    vec3 q = p - LICHEN_P;
    if(randomFloat() < 0.7*patches(q + vec3(8.1), 9.0, 0.2)){
        Material m = defaultMaterial();  //gloss
        m.surface.diffuse   = vec3(0.75, 0.55, 0.25);
        m.surface.roughness = 0.49;
        m.surface.gloss     = 0.02;
        return m;
    }
    if(randomFloat() < patches(q, 5.0, 0.35)){
        Material m = defaultMaterial();  //gloss
        m.surface.diffuse   = vec3(0.55, 0.62, 0.42);
        m.surface.roughness = 0.49;
        m.surface.gloss     = 0.02;
        return m;
    }
    Material m = defaultMaterial();  //matte
    m.surface.diffuse = vec3(0.4, 0.4, 0.42);
    return m;
}

//--- planet ------------------------------------------------------------

const vec3 PLANET_P = vec3(3.0, 1.2, 0.0);

float sdf_planet(vec3 p){
    vec3 q = p - PLANET_P;
    return ballDistance(q, 1.2);
}

float trace_planet(Ray ray){
    return ballTrace(ray, PLANET_P, 1.2);
}

Material material_planet(vec3 p, inout vec3 n){
    vec3 q = p - PLANET_P;
    if(randomFloat() < smoothstep(0.68, 0.8, abs((q/1.2).y) + 0.08*fbm(5.0*(q/1.2)))){
        Material m = defaultMaterial();  //matte
        m.surface.diffuse = vec3(0.92);
        return m;
    }
    if(randomFloat() < smoothstep(0.48, 0.53, fbm(2.2*(q/1.2) + vec3(7.7)))){
        Material m = defaultMaterial();  //matte
        m.surface.diffuse = mix(vec3(0.20, 0.30, 0.12), vec3(0.45, 0.36, 0.22), fbm(6.0*(q/1.2)));
        return m;
    }
    Material m = defaultMaterial();  //gloss
    m.surface.diffuse   = vec3(0.03, 0.1, 0.22);
    m.surface.roughness = 0.0004;
    m.surface.gloss     = 0.08;
    return m;
}

//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(-5.0, 11.0, 12.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return ballDistance(q, 1.5);
}

float trace_light(Ray ray){
    return ballTrace(ray, LIGHT_P, 1.5);
}

Material material_light(vec3 p, inout vec3 n){
    Material m = defaultMaterial();  //light
    m.surface.emit = 60.0*vec3(1.0, 0.96, 0.9);
    return m;
}

//--- room --------------------------------------------------------------

const vec3 ROOM_P = vec3(0.0, 6.2, 0.0);

//the room SOLID is everything outside the box, so its interior is open air and
//regionAt() returns ID_NONE there
float sdf_room(vec3 p){
    vec3 q = p - ROOM_P;
    return roomDistance(q, vec3(12.0, 6.5, 26.0));
}

float trace_room(Ray ray){
    return roomTrace(ray, ROOM_P, vec3(12.0, 6.5, 26.0));
}

Material material_room(vec3 p, inout vec3 n){
    vec3 q = p - ROOM_P;
    int faceData = roomFaceData(q, vec3(12.0, 6.5, 26.0));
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
    gSDF[ID_MARBLE] = sdf_marble(p);
    gSDF[ID_WOOD] = sdf_wood(p);
    gSDF[ID_GRANITE] = sdf_granite(p);
    gSDF[ID_LAPIS] = sdf_lapis(p);
    gSDF[ID_AGATE] = sdf_agate(p);
    gSDF[ID_DAMASCUS] = sdf_damascus(p);
    gSDF[ID_RUST] = sdf_rust(p);
    gSDF[ID_PATINA] = sdf_patina(p);
    gSDF[ID_LAVA] = sdf_lava(p);
    gSDF[ID_SMUDGE] = sdf_smudge(p);
    gSDF[ID_DUST] = sdf_dust(p);
    gSDF[ID_SNOW] = sdf_snow(p);
    gSDF[ID_LICHEN] = sdf_lichen(p);
    gSDF[ID_PLANET] = sdf_planet(p);
    gSDF[ID_LIGHT] = sdf_light(p);
    gSDF[ID_ROOM] = sdf_room(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_MARBLE) return sdf_marble(p);
    if(id == ID_WOOD) return sdf_wood(p);
    if(id == ID_GRANITE) return sdf_granite(p);
    if(id == ID_LAPIS) return sdf_lapis(p);
    if(id == ID_AGATE) return sdf_agate(p);
    if(id == ID_DAMASCUS) return sdf_damascus(p);
    if(id == ID_RUST) return sdf_rust(p);
    if(id == ID_PATINA) return sdf_patina(p);
    if(id == ID_LAVA) return sdf_lava(p);
    if(id == ID_SMUDGE) return sdf_smudge(p);
    if(id == ID_DUST) return sdf_dust(p);
    if(id == ID_SNOW) return sdf_snow(p);
    if(id == ID_LICHEN) return sdf_lichen(p);
    if(id == ID_PLANET) return sdf_planet(p);
    if(id == ID_LIGHT) return sdf_light(p);
    return sdf_room(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout vec3 n, bool front){
    if(id == ID_MARBLE) return material_marble(p, n);
    if(id == ID_WOOD) return material_wood(p, n);
    if(id == ID_GRANITE) return material_granite(p, n);
    if(id == ID_LAPIS) return material_lapis(p, n);
    if(id == ID_AGATE) return material_agate(p, n);
    if(id == ID_DAMASCUS) return material_damascus(p, n);
    if(id == ID_RUST) return material_rust(p, n);
    if(id == ID_PATINA) return material_patina(p, n);
    if(id == ID_LAVA) return material_lava(p, n);
    if(id == ID_SMUDGE) return material_smudge(p, n);
    if(id == ID_DUST) return material_dust(p, n);
    if(id == ID_SNOW) return material_snow(p, n);
    if(id == ID_LICHEN) return material_lichen(p, n);
    if(id == ID_PLANET) return material_planet(p, n);
    if(id == ID_LIGHT) return material_light(p, n);
    return material_room(p, n);
}

bool insideOf(int id, vec3 p){
    if(id == ID_MARBLE) return sdf_marble(p) < 0.0;
    if(id == ID_WOOD) return sdf_wood(p) < 0.0;
    if(id == ID_GRANITE) return sdf_granite(p) < 0.0;
    if(id == ID_LAPIS) return sdf_lapis(p) < 0.0;
    if(id == ID_AGATE) return sdf_agate(p) < 0.0;
    if(id == ID_DAMASCUS) return sdf_damascus(p) < 0.0;
    if(id == ID_RUST) return sdf_rust(p) < 0.0;
    if(id == ID_PATINA) return sdf_patina(p) < 0.0;
    if(id == ID_LAVA) return sdf_lava(p) < 0.0;
    if(id == ID_SMUDGE) return sdf_smudge(p) < 0.0;
    if(id == ID_DUST) return sdf_dust(p) < 0.0;
    if(id == ID_SNOW) return sdf_snow(p) < 0.0;
    if(id == ID_LICHEN) return sdf_lichen(p) < 0.0;
    if(id == ID_PLANET) return sdf_planet(p) < 0.0;
    if(id == ID_LIGHT) return sdf_light(p) < 0.0;
    if(id == ID_ROOM) return sdf_room(p) < 0.0;
    return false;
}

//--- Scene intersections -----------------------------------------------

float sdf_Scene(vec3 p){
    return maxDist;  //nothing here is marched
}

float trace_Scene(Ray ray){
    float d = maxDist;
    d = min(d, trace_marble(ray));
    d = min(d, trace_wood(ray));
    d = min(d, trace_granite(ray));
    d = min(d, trace_lapis(ray));
    d = min(d, trace_agate(ray));
    d = min(d, trace_damascus(ray));
    d = min(d, trace_rust(ray));
    d = min(d, trace_patina(ray));
    d = min(d, trace_lava(ray));
    d = min(d, trace_smudge(ray));
    d = min(d, trace_dust(ray));
    d = min(d, trace_snow(ray));
    d = min(d, trace_lichen(ray));
    d = min(d, trace_planet(ray));
    d = min(d, trace_light(ray));
    d = min(d, trace_room(ray));
    return d;
}

//--- Light aiming ------------------------------------------------------

int numLights(){ return 2; }

void lightSphere(int i, out vec3 c, out float r){
    if(i == 0){ c = LAVA_P; r = 1.2; return; }
    c = LIGHT_P; r = 1.5;
}
