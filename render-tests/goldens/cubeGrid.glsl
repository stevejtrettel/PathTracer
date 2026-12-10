//--- library: glsl/shapes/tilings/cubeGrid.glsl ---
//----------------------------------------------------------------------------
// cubeGrid: a lattice of rounded bars, one in each cell, standing on y = 0.
// After Inigo Quilez's "equalizer city", without the audio.
//
// A cell's height mixes a smooth `swell` over neighbourhoods with a `jitter`
// for each cell, and `contrast` shapes the result.
//
// The distance measures the 3x3 cells around the point, then takes the min
// with the clearance to everything outside those nine. Without that, a tall
// bar two cells away could be nearer than all nine, and the march would step
// through it.
//
// `tiles` cuts the lattice to a finite block, along cell walls.
//
// Has a vec4 `cellData` for colouring (docs/shape-data.md): the cell's id,
// its height fraction, how far up the bar the point is, and the swell.
//----------------------------------------------------------------------------


//the cell's random number, in [0,1)
float cubeGrid_id(vec2 cell, float seed){
    return fieldHash(vec3(cell, seed));
}

//the cell's height fraction, in [0,1]. With contrast > 1, a few towers stand
//over many low blocks.
float cubeGrid_f(vec2 cell, float clumpFreq, float jitter, float contrast, float seed){
    float swell = valueNoise(vec3(clumpFreq*cell, seed));
    float f     = mix(swell, cubeGrid_id(cell, seed), jitter);
    return pow(clamp(f, 0.0, 1.0), contrast);
}

//one bar: a box with half-width barHalf standing on y = 0, its edges rounded
//by bevel. The box is shrunk by the bevel first, so barHalf and h are the
//bar's true half-width and height.
float cubeGrid_bar(vec3 q, float h, float barHalf, float bevel){
    vec3 ext = vec3(max(barHalf - bevel, 0.0),
                    max(0.5*h    - bevel, 0.0),
                    max(barHalf - bevel, 0.0));
    return boxDistance(q - vec3(0.0, 0.5*h, 0.0), ext) - bevel;
}


// p is in the lattice's own coordinates: cell (0,0) covers [0,spacing] in x
// and z, and every bar stands on the plane y = 0.
float cubeGridDistance(vec3 p, float spacing, float barHalf, float bevel, float height,
                       float clumpFreq, float jitter, float contrast, float seed, vec2 tiles){
    vec2 base = floor(p.xz/spacing);
    vec2 frac = p.xz/spacing - base;              //where p is in its cell, in [0,1)

    //the 3x3 cells around p
    float d = 1.0e9;
    for(int j = -1; j <= 1; j++){
        for(int i = -1; i <= 1; i++){
            vec2  cell = base + vec2(float(i), float(j));
            float h    = height*cubeGrid_f(cell, clumpFreq, jitter, contrast, seed);
            vec3  q    = p - spacing*vec3(cell.x + 0.5, 0.0, cell.y + 0.5);
            d = min(d, cubeGrid_bar(q, h, barHalf, bevel));
        }
    }

    //every other cell is at least `ring` away horizontally. No bar is above
    //`height` or below y = 0, so it is at least `clear` away vertically.
    float ring  = spacing*min(min(frac.x + 1.0, 2.0 - frac.x),
                              min(frac.y + 1.0, 2.0 - frac.y));
    float clear = max(max(p.y - height, 0.0), max(-p.y, 0.0));
    d = min(d, length(vec2(ring, clear)));

    //the block: cells -tiles to tiles, cut along cell walls so no bar is
    //sliced. Cell c covers [c, c+1]*spacing, so the block is
    //[-tiles, tiles+1]*spacing, centred half a cell off the origin.
    vec2  e     = abs(p.xz - 0.5*spacing) - spacing*(tiles + 0.5);
    float block = min(max(e.x, e.y), 0.0) + length(max(e, 0.0));
    return max(d, block);
}


// the block as a bounding box: the tiles in xz, and the tallest possible bar
// in y
float cubeGridBound(vec3 p, float spacing, float bevel, float height, vec2 tiles){
    vec3 c   = vec3(0.5*spacing, 0.5*height, 0.5*spacing);    //the block's centre
    vec3 ext = vec3(spacing*(tiles.x + 0.5), 0.5*height + bevel, spacing*(tiles.y + 0.5));
    return boxDistance(p - c, ext);
}


// the cell under q: (id, height fraction, height up the bar, swell)
vec4 cubeGridCellData(vec3 q, float spacing, float height,
                      float clumpFreq, float jitter, float contrast, float seed){
    vec2  cell  = floor(q.xz/spacing);
    float f     = cubeGrid_f(cell, clumpFreq, jitter, contrast, seed);
    float swell = valueNoise(vec3(clumpFreq*cell, seed));
    float up    = clamp(q.y/max(height*f, 1.0e-3), 0.0, 1.0);
    return vec4(cubeGrid_id(cell, seed), f, up, swell);
}


//the palette rides the district, nudged by the cell's own id
vec3 barPalette(vec4 cell){
    float t = mix(cell.w, cell.x, 0.3) + paletteShift;
    return 0.5 + 0.5*cos(6.2831*(t + vec3(0.0, 0.33, 0.67)));
}

//painted bars: low blocks read darker than towers, and every bar shades
//down toward its base
vec3 barPaint(vec4 cell){
    vec3 c = barPalette(cell)*mix(0.5, 1.0, cell.y);
    return mix(0.62*c, c, cell.z);
}


//--- the objects, inner to outer
const int ID_CITY = 0;
const int ID_GROUND = 1;
const int ID_LIGHT = 2;

const int N_OBJ = 3;
float gSDF[N_OBJ];


//--- city --------------------------------------------------------------

const vec3 CITY_P = vec3(0.0);

float sdf_city(vec3 p){
    vec3 q = p - CITY_P;
    return cubeGridDistance(q, 1.0, 0.4, 0.1, towerHeight, districtSize, cellJitter, heightPower, citySeed, vec2(9.0, 9.0));
}

float bound_city(vec3 p){
    vec3 q = p - CITY_P;
    return cubeGridBound(q, 1.0, 0.1, towerHeight, vec2(9.0, 9.0));
}

Material material_city(vec3 p, inout Vector n){
    vec3 q = p - CITY_P;
    vec4 cellData = cubeGridCellData(q, 1.0, towerHeight, districtSize, cellJitter, heightPower, citySeed);
    if(cellData.x > 1.0 - lampChance){
        Material m = defaultMaterial();      //light
        m.surf.emit = (lampPower*(0.35 + cellData.y))*mix(barPalette(cellData), vec3(1.0), 0.15);
        return m;
    }
    if(cellData.x < metalChance){
        Material m = defaultMaterial();      //metal
        m.surf.diffuse = mix(barPalette(cellData), vec3(0.86, 0.88, 0.92), 0.35);
        m.surf.specular = mix(barPalette(cellData), vec3(0.86, 0.88, 0.92), 0.35);
        m.surf.roughness = barRough;
        m.surf.gloss = 1.0;
        return m;
    }
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = barPaint(cellData);
    m.surf.roughness = barRough;
    m.surf.gloss = 0.06;
    return m;
}


//--- ground ------------------------------------------------------------

const vec3 GROUND_P = vec3(0.0);

float sdf_ground(vec3 p){
    vec3 q = p - GROUND_P;
    return planeDistance(q, vec3(0.0, 1.0, 0.0));
}

float trace_ground(Vector tv){
    return planeTrace(tv, GROUND_P, vec3(0.0, 1.0, 0.0));
}

Material material_ground(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //gloss
    m.surf.diffuse = vec3(0.055, 0.052, 0.06);
    m.surf.roughness = 0.35;
    m.surf.gloss = 0.04;
    return m;
}


//--- light -------------------------------------------------------------

const vec3 LIGHT_P = vec3(17.0, 15.0, 20.0);

float sdf_light(vec3 p){
    vec3 q = p - LIGHT_P;
    return sphereDistance(q, 7.0);
}

float trace_light(Vector tv){
    return sphereTrace(tv, LIGHT_P, 7.0);
}

Material material_light(vec3 p, inout Vector n){
    Material m = defaultMaterial();      //light
    m.surf.emit = 26.0*vec3(1.0, 0.88, 0.72);
    return m;
}


//--- the lists ---------------------------------------------------------

void sdfAll(vec3 p){
    gSDF[ID_CITY] = sdf_city(p);
    gSDF[ID_GROUND] = sdf_ground(p);
    gSDF[ID_LIGHT] = sdf_light(p);
}

float sdfOf(int id, vec3 p){
    if(id == ID_CITY){ return sdf_city(p); }
    if(id == ID_GROUND){ return sdf_ground(p); }
    return sdf_light(p);
}

bool isSheet(int id){ return false; }

Material materialOf(int id, vec3 p, inout Vector n, bool front){
    if(id == ID_CITY){ return material_city(p, n); }
    if(id == ID_GROUND){ return material_ground(p, n); }
    return material_light(p, n);
}


//--- the scene ---------------------------------------------------------

float sdf_Scene(Vector tv){
    vec3 p = tv.pos;
    float d = maxDist;
    float b_city = bound_city(p);
    d = min(d, (b_city > BOUND_MARGIN) ? b_city : sdf_city(p));
    return d;
}

float trace_Scene(Vector tv){
    float d = maxDist;
    d = min(d, trace_ground(tv));
    d = min(d, trace_light(tv));
    return d;
}

int numLights(){ return 1; }

void lightSphere(int i, out vec3 c, out float r){
    c = LIGHT_P; r = 7.0;
}
