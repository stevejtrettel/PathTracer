//----------------------------------------------------------------------------
// ops: carve. Erode or grow a solid with several octaves of a sphere lattice.
//
// This is Inigo Quilez's fbmSDF (https://iquilezles.org/articles/fbmsdf). It
// is not displacement. `d + amp*noise(p)` is not a distance field, so
// displace() has to shorten every march step and enlarge its bound. Carving
// subtracts a distance field instead (a lattice of spheres), with a smooth
// max, and a smooth max of two distance fields is still one. Carving only
// removes, so the uncarved shape is still a valid bound.
//
// Uses ops/smooth.glsl and fieldHash (math/noise.glsl).
//----------------------------------------------------------------------------

const float CARVE_LACUNARITY = 2.0;

//the rotation between octaves, so the lattices never line up (IQ's matrix)
const mat3 CARVE_ROT = mat3( 0.00,  0.80,  0.60,
                            -0.80,  0.36, -0.48,
                            -0.60, -0.48,  0.64);

//one sphere at each corner of the unit cell, with a radius from the corner's
//hash. `erosion` scales every radius: 0 removes nothing, 1 is 0.7 of a cell.
//
//Taking the min over the 8 corners is an approximation: a sphere one cell
//further away can be nearer than all eight. Used to subtract, the error is
//small. Do not use this as a distance function on its own.
float opCarveCell(vec3 p, float erosion){
    vec3  i = floor(p);
    vec3  f = p - i;
    float d = 1.0e9;
    for(int x = 0; x <= 1; x++){
        for(int y = 0; y <= 1; y++){
            for(int z = 0; z <= 1; z++){
                vec3  c = vec3(float(x), float(y), float(z));
                float r = fieldHash(i + c);
                d = min(d, length(f - c) - erosion*r*r*0.7);
            }
        }
    }
    return d;
}

//carve `d` with `octaves` of that lattice, each half the size of the last and
//`gain` times its amplitude. Returns a distance that never oversteps.
//
//Octave i has amplitude gain^i at frequency LACUNARITY^i, so its gradient is
//at most (gain*LACUNARITY)^i. A smooth max is as steep as its steepest part.
//With gain <= 1/LACUNARITY every octave has gradient at most 1 and the result
//is a true distance. Above that, the result is divided by the steepest
//gradient (`lip`), which makes the march steps shorter.
float opCarveFbm(vec3 p, float d, int octaves, float erosion, float gain, float blend, float seed){
    vec3  q   = p + vec3(seed);
    float s   = 1.0;      //this octave's amplitude
    float g   = 1.0;      //this octave's gradient bound
    float lip = 1.0;      //the steepest octave so far

    for(int i = 0; i < octaves; i++){
        lip = max(lip, g);
        d   = opSmoothIntersect(d, -s*opCarveCell(q, erosion), blend*s);
        q   = CARVE_LACUNARITY*(CARVE_ROT*q);
        s  *= gain;
        g  *= gain*CARVE_LACUNARITY;
    }
    return d/lip;
}

//accrete: the same octaves grow on the surface instead of being removed. Each
//octave's spheres are first limited to a thin layer near the current surface
//(within REACH times the octave's size), or the lattice would add blobs
//everywhere in space. Then they are joined on with a smooth union.
//
//An octave adds at most REACH*s past the surface, and the smooth union at
//most blend*s/4 more. Over all octaves that sums to
//(REACH + 0.25*blend)/(1 - gain), which is how far the generator enlarges the
//bound. So gain must be below 1.
const float ACCRETE_REACH = 0.1;

float opAccreteFbm(vec3 p, float d, int octaves, float erosion, float gain, float blend, float seed){
    vec3  q   = p + vec3(seed);
    float s   = 1.0;      //this octave's amplitude
    float g   = 1.0;      //this octave's gradient bound
    float lip = 1.0;      //the steepest octave so far

    for(int i = 0; i < octaves; i++){
        lip     = max(lip, g);
        float n = s*opCarveCell(q, erosion);
        n = opSmoothIntersect(n, d - ACCRETE_REACH*s, blend*s);   //only near the current surface
        d = opSmoothUnion(d, n, blend*s);                         //grow it on
        q = CARVE_LACUNARITY*(CARVE_ROT*q);
        s *= gain;
        g *= gain*CARVE_LACUNARITY;
    }
    return d/lip;
}
