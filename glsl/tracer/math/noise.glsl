// Noise for material fields and shape displacement.
// See glsl/library/materials/ for examples.

float fieldHash(vec3 p){
    return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453);
}

// trilinear value noise
float valueNoise(vec3 p){
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f*f*(3.-2.*f);
    // Interpolate along x on each edge, then along y and z.
    float x00 = mix(fieldHash(i+vec3(0,0,0)), fieldHash(i+vec3(1,0,0)), u.x);
    float x10 = mix(fieldHash(i+vec3(0,1,0)), fieldHash(i+vec3(1,1,0)), u.x);
    float x01 = mix(fieldHash(i+vec3(0,0,1)), fieldHash(i+vec3(1,0,1)), u.x);
    float x11 = mix(fieldHash(i+vec3(0,1,1)), fieldHash(i+vec3(1,1,1)), u.x);
    return mix(mix(x00, x10, u.y), mix(x01, x11, u.y), u.z);
}

//4-octave fractal noise, roughly in [0,1]
float fbm(vec3 p){
    float v = 0.;
    float a = 0.5;
    for(int i = 0; i < 4; i++){
        v += a*valueNoise(p);
        p *= 2.03;
        a *= 0.5;
    }
    return v;
}

//2-octave fractal noise, roughly in [0,1]. cheaper and smoother than fbm():
// For an axis with cubic weight u=t*t*(3-2*t), u'^2 <= 12*u*(1-u).
// Think of the eight corner values as a random variable, with independent
// axis choices of probability u. The three one-axis projections are
// orthogonal, so sum(u*(1-u)*(difference of conditional means)^2) is
// at most the variance, <= 1/4. Hence |grad valueNoise| <= sqrt(3).
// Sum amplitude * frequency per octave, including fbm2's normalization:
// |grad fbm| <= sqrt(3)*0.5*sum((2.03/2)^i, i=0..3) < 3.55
// |grad fbm2| <= sqrt(3)*(0.5+0.25*2.03)/0.75 < 2.33
// use this one to displace a surface, where a smaller gradient means bigger
// march steps; fbm() is fine for color.
float fbm2(vec3 p){
    return (0.5*valueNoise(p) + 0.25*valueNoise(2.03*p))/0.75;
}

// domain warp: displace p by a noise vector before sampling another pattern
vec3 fieldWarp(vec3 p, float amount){
    return p + amount*vec3( fbm(p),
                            fbm(p+vec3(5.2,1.3,7.1)),
                            fbm(p+vec3(9.7,3.1,0.4)) );
}

// cellular (Worley) noise: one feature point per lattice cell. F1 = distance
// to the nearest point; worleyEdge = F2-F1, which is 0 exactly on the borders
// between cells — crack networks, crackle glaze, scales, plates.
vec3 fieldCellPoint(vec3 cell){
    return cell + vec3(fieldHash(cell), fieldHash(cell+31.7), fieldHash(cell+77.3));
}

void worleyF(vec3 p, float freq, out float F1, out float F2){
    vec3 q = freq*p;
    vec3 i = floor(q);
    F1 = 8.;
    F2 = 8.;
    for(int x = -1; x <= 1; x++){
        for(int y = -1; y <= 1; y++){
            for(int z = -1; z <= 1; z++){
                float d = length(q - fieldCellPoint(i + vec3(x,y,z)));
                if(d < F1){
                    F2 = F1;
                    F1 = d;
                }
                else if(d < F2){
                    F2 = d;
                }
            }
        }
    }
}

float worley(vec3 p, float freq){
    float first, second;
    worleyF(p, freq, first, second);
    return first;
}

float worleyEdge(vec3 p, float freq){
    float first, second;
    worleyF(p, freq, first, second);
    return second - first;
}
