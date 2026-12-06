//-------------------------------------------------
// NOISE AND PATTERNS — the math that material values are built from
//
//   1. NOISE     — one canonical hash / value noise / fbm / worley
//   2. PATTERNS  — scalar masks in [0,1] with artistic knobs (veins, rings,
//                  patches, speckle, drainage, damascusBands)
//
// Pure functions of a point: no Material appears in this file. A material is
// defined in JS, and reads these in its values — `diffuse: mix(a, b, veins(q,
// 3.5, 4.0))`. The looks built from them (marble, rust, lapis, ...) are the
// presets in js/presets/materialFields.js.
//-------------------------------------------------


//------ 1 · noise ----------------------------------------------------------

float fieldHash(vec3 p){
    return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453);
}

//trilinear value noise
float valueNoise(vec3 p){
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f*f*(3.-2.*f);
    return mix( mix( mix(fieldHash(i+vec3(0,0,0)), fieldHash(i+vec3(1,0,0)), u.x),
                     mix(fieldHash(i+vec3(0,1,0)), fieldHash(i+vec3(1,1,0)), u.x), u.y),
                mix( mix(fieldHash(i+vec3(0,0,1)), fieldHash(i+vec3(1,0,1)), u.x),
                     mix(fieldHash(i+vec3(0,1,1)), fieldHash(i+vec3(1,1,1)), u.x), u.y), u.z);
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

//2-octave fractal noise, normalised to roughly [0,1] so it drops in for fbm().
//
//Half the hashes, and — because each octave of an fbm contributes the SAME
//gradient (amplitude halves as frequency doubles) — about 1.6x less gradient:
//|grad fbm(f*p)| <= 3.26*f, |grad fbm2(f*p)| <= 2.01*f.
//
//That second number matters twice over for DISPLACEMENT, where the gradient sets
//the Lipschitz divisor and the divisor sets the march step length. Prefer this
//for geometry; fbm() is fine for colour, which is paid once per hit rather than
//once per march step.
float fbm2(vec3 p){
    return (0.5*valueNoise(p) + 0.25*valueNoise(2.03*p))/0.75;
}

//domain warp: displace p by a noise vector before sampling another pattern
vec3 fieldWarp(vec3 p, float amount){
    return p + amount*vec3( fbm(p),
                            fbm(p+vec3(5.2,1.3,7.1)),
                            fbm(p+vec3(9.7,3.1,0.4)) );
}


//cellular (Worley) noise: one feature point per lattice cell. F1 = distance
//to the nearest point; worleyEdge = F2-F1, which is 0 exactly on the borders
//between cells — crack networks, crackle glaze, scales, plates.
vec3 fieldCellPoint(vec3 cell){
    return cell + vec3(fieldHash(cell), fieldHash(cell+31.7), fieldHash(cell+77.3));
}

void worleyF(vec3 p, float freq, out float F1, out float F2){
    vec3 q = freq*p;
    vec3 i = floor(q);
    F1 = 8.; F2 = 8.;
    for(int x=-1;x<=1;x++){
    for(int y=-1;y<=1;y++){
    for(int z=-1;z<=1;z++){
        float d = length(q - fieldCellPoint(i + vec3(x,y,z)));
        if(d < F1){ F2 = F1; F1 = d; }
        else if(d < F2){ F2 = d; }
    }}}
}

float worley(vec3 p, float freq){ float a; float b; worleyF(p, freq, a, b); return a; }
float worleyEdge(vec3 p, float freq){ float a; float b; worleyF(p, freq, a, b); return b - a; }


//------ 2 · patterns -------------------------------------------------------

//turbulence-warped sine sheets, sharpened: thin marble veins (sharpness ~4)
float veins(vec3 p, float freq, float sharpness){
    float turb  = fbm(freq*p);
    float sheet = sin(freq*(p.x + 0.6*p.y) + 5.*turb);
    return pow(1.-abs(sheet), sharpness);
}

//concentric rings about the local y-axis: wood grain, agate banding
float rings(vec3 p, float freq, float wobble){
    float r = length(p.xz);
    return 0.5 + 0.5*sin(6.28318*freq*r + wobble*fbm(3.*p));
}

//thresholded fbm coverage mask: rust, lichen, patina. coverage 0 = none,
//1 = everywhere; soft-edged so blends read as crusts, not decals
float patches(vec3 p, float freq, float coverage){
    return smoothstep(0.85-coverage, 1.05-coverage, fbm(freq*p));
}

//cellular flecks: granite, terrazzo
float speckle(vec3 p, float freq, float density){
    return step(1.-density, fieldHash(floor(freq*p)));
}

//height gradient with noisy wobble: 0 at the top (y=h1), 1 at the bottom
//(y=h0) — drainage, sediment, dust settling
float drainage(vec3 p, float h0, float h1){
    float t = clamp((h1 - p.y)/(h1 - h0), 0., 1.);
    return clamp(t + 0.15*(fbm(2.5*p)-0.5), 0., 1.);
}

//forge-folded bands: heavily warped sheets alternating 0 and 1 — the domain
//warp is what makes it read as forged (damascus steel)
float damascusBands(vec3 p){
    vec3 q = fieldWarp(2.*p, 1.2);
    return 0.5 + 0.5*sin(9.*q.x + 4.*fbm(3.*q));
}
