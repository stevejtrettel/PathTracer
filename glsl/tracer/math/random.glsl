// Each pixel gets its own PCG stream for each sample.
// Jarzynski & Olano, "Hash Functions for GPU Rendering" (2020).
uint seed;

uint pcgStep(uint state){
    return state * 747796405u + 2891336453u;
}

uint pcgOutput(uint state){
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

uint pcgHash(uint value){
    return pcgOutput(pcgStep(value));
}

void initRandom(vec2 pixel, float frame){
    uint pixelHash = pcgHash(uint(pixel.x) + pcgHash(uint(pixel.y)));
    seed = pcgHash(pixelHash ^ pcgHash(uint(frame) + 0x632be5abu));
}

// The top 24 bits fit exactly in a float. Divide by 2^24 to get [0, 1).
float randomFloat(){
    seed = pcgStep(seed);
    return float(pcgOutput(seed) >> 8u) * (1. / 16777216.);
}

float randomFloat(float a, float b){
    return a + (b - a)*randomFloat();
}

vec2 randomVec2(){
    float u = randomFloat();
    float v = randomFloat();
    return vec2(u, v);
}

// Uniform height and azimuth give uniform area on the unit sphere.
vec3 unitVec3From(vec2 u){
    float z = u.x*2. - 1.;
    float angle = u.y * 2.*PI;
    float radius = sqrt(1. - z*z);
    return vec3(radius*cos(angle), radius*sin(angle), z);
}

vec3 randomUnitVec3(){
    return unitVec3From(randomVec2());
}

// Box-Muller turns two uniform draws into independent standard normals.
vec2 randomGaussian2D(){
    float u = randomFloat();
    float v = randomFloat();
    float r = sqrt(abs(2.*log(max(u, 1e-37))));
    return vec2(r*cos(2.*PI*v), r*sin(2.*PI*v));
}

float randomGaussian(float mean, float stdev){
    return stdev*randomGaussian2D().x + mean;
}

// Invert the exponential CDF, keeping the argument of log positive.
float randomExponential(float mean){
    float u = randomFloat();
    return -mean * log(max(1. - u, 1e-30));
}
