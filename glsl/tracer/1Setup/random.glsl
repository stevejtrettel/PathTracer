
//-------------------------------------------------
//Random Number Generators
//all the random functions go here
//which are geometry independent
//-------------------------------------------------



//-------------------------------------------------
// The random numbers of one path: PCG
//-------------------------------------------------
// each pixel has its own stream, set up once per frame by initRandom().
// the generator is PCG (Jarzynski & Olano, "Hash Functions for GPU
// Rendering", 2020).

uint seed;          //the state of the stream
uint pixelHash;     //a hash of the pixel (and HD tile)
uint sampleIndex;   //which sample of this pixel this is (the frame number)
int  pathBounce;    //which bounce the path is on (set by pathTrace): 0 = the first hit


//a 32-bit integer hash
uint pcgHash(uint v){
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}


//set up this pixel's randomness for this frame.
//tile is the tile of an HD render (0 otherwise), so tiles do not repeat each other
void initRandom(vec2 fCoord, float frame, uint tile){
    pixelHash   = pcgHash(uint(fCoord.x) + pcgHash(uint(fCoord.y) + pcgHash(tile)));
    sampleIndex = uint(frame);
    seed        = pcgHash(pixelHash ^ pcgHash(sampleIndex + 0x632be5abu));
    pathBounce  = 0;
}


//return a random float in [0,1)
float randomFloat(){
    seed = seed * 747796405u + 2891336453u;
    uint word = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u;
    word = (word >> 22u) ^ word;
    return float(word >> 8u) * (1. / 16777216.);
}


//-------------------------------------------------
// Low-discrepancy samples for the dimensions that matter most
//-------------------------------------------------
// random samples clump. a low-discrepancy sequence spreads a pixel's samples
// evenly over the frames instead, so the image clears up faster. this is
// scrambled Sobol (Burley, "Practical Hash-based Owen Scrambling", JCGT 2020).
// only the few uses below draw from it; everything else is PCG.

const uint LD_JITTER     = 0u;   //sub-pixel jitter (camera.glsl)
const uint LD_APERTURE   = 1u;   //lens sample (camera.glsl)
const uint LD_BOUNCE_DIR = 2u;   //first-bounce diffuse direction (scatter.glsl)
const uint LD_BOUNCE_EVT = 3u;   //first-bounce event choice + wavelength (scatter.glsl, traceShader.glsl)

uint reverseBits(uint x){
    x = ((x & 0xaaaaaaaau) >> 1u) | ((x & 0x55555555u) << 1u);
    x = ((x & 0xccccccccu) >> 2u) | ((x & 0x33333333u) << 2u);
    x = ((x & 0xf0f0f0f0u) >> 4u) | ((x & 0x0f0f0f0fu) << 4u);
    x = ((x & 0xff00ff00u) >> 8u) | ((x & 0x00ff00ffu) << 8u);
    return (x >> 16u) | (x << 16u);
}

//a hash in which each bit depends only on the bits below it
uint lkPermutation(uint x, uint s){
    x += s;
    x ^= x * 0x6c50b47cu;
    x ^= x * 0xb82f1e52u;
    x ^= x * 0xc7afe638u;
    x ^= x * 0x8d22f6e6u;
    return x;
}

//scramble a binary fraction
uint nestedUniformScramble(uint x, uint s){
    return reverseBits(lkPermutation(reverseBits(x), s));
}

//the second Sobol dimension (the first is reverseBits(i))
uint sobol1(uint i){
    uint r = 0u;
    uint v = 0x80000000u;
    for(int k = 0; k < 32; k++){
        if(i == 0u){ break; }
        if((i & 1u) != 0u){ r ^= v; }
        i >>= 1u;
        v ^= v >> 1u;
    }
    return r;
}

//this pixel's current sample for use `slot`, in [0,1)^2
vec2 ldSample2D(uint slot){
    uint s = pcgHash(pixelHash ^ (slot * 0x9e3779b9u + 0x85ebca6bu));
    uint i = nestedUniformScramble(sampleIndex, s);          //shuffle the order
    uint x = nestedUniformScramble(reverseBits(i), pcgHash(s ^ 0x68bc21ebu));
    uint y = nestedUniformScramble(sobol1(i),       pcgHash(s ^ 0x02e5be93u));
    return vec2(float(x >> 8u), float(y >> 8u)) * (1. / 16777216.);
}


//return a random float in the interval [a,b]
float randomFloat(float a,float b){
    return a+(b-a)*randomFloat();
}




//unit vector from a point u in [0,1)^2, uniform on the sphere when u is:
//this is thanks to archimedes sphere and the cylinder
vec3 unitVec3From(vec2 u)
{
    float z = u.x * 2.0f - 1.0f;
    float a = u.y * 2.*PI;
    float r = sqrt(1.0f - z * z);
    float x = r * cos(a);
    float y = r * sin(a);
    return vec3(x, y, z);
}

//random unit vector at origin
vec3 randomUnitVec3()
{
    float u = randomFloat();
    float v = randomFloat();
    return unitVec3From(vec2(u, v));
}




//this is an idea for sampling a normal distribution from wikipedia
//by getting two independent normally distributed values out of two uniform distributed values
vec2 randomGaussian2D(){
    float u=randomFloat();
    float v=randomFloat();

    //(keep u away from 0, where log is -infinity)
    float r=sqrt(abs(2.*log(max(u, 1e-37))));
    float x=r*cos(2.*PI*v);
    float y=r*sin(2.*PI*v);

    return vec2(x,y);

}



//get a single one by just projecting off one of them
float randomGaussian(float mean, float stdev){

    //get 1d normal sample:
    float x=randomGaussian2D().x;

    //adjust for mean and variance:
    return stdev*x+mean;
}



// get a single random sample from an exponential distribtution of specified mean
//calculated by sampling uniform, and inverting CDF:
//https://www.baeldung.com/cs/sampling-exponential-distribution
float randomExponential(float mean){
    float u = randomFloat();
    //(keep the log away from 0)
    float x = - mean * log(max(1.-u, 1e-30));
    return x;
}






