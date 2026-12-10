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
