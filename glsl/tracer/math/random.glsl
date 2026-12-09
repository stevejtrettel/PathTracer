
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


//a 32-bit integer hash
uint pcgHash(uint v){
    uint state = v * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}


//set up this pixel's randomness for this frame.
//tile is the tile of an HD render (0 otherwise), so tiles do not repeat each other
void initRandom(vec2 fCoord, float frame, uint tile){
    uint pixelHash = pcgHash(uint(fCoord.x) + pcgHash(uint(fCoord.y) + pcgHash(tile)));
    seed = pcgHash(pixelHash ^ pcgHash(uint(frame) + 0x632be5abu));
}


//return a random float in [0,1)
float randomFloat(){
    seed = seed * 747796405u + 2891336453u;
    uint word = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u;
    word = (word >> 22u) ^ word;
    return float(word >> 8u) * (1. / 16777216.);
}


//two random floats in [0,1)
vec2 randomVec2(){
    float u = randomFloat();
    float v = randomFloat();
    return vec2(u, v);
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
    return unitVec3From(randomVec2());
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






