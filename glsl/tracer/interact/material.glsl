//-------------------------------------------------
// MATERIALS  (docs/material-system.md)
//
// a Material is a SURFACE plus the MEDIUM inside it:
//   Surface — what happens where a ray hits: colors, roughness, how much
//             reflects or passes through. scatter() reads only this.
//   Medium  — what happens along a ray inside: the index of refraction,
//             absorption, glow, and scattering.
//-------------------------------------------------


struct Surface{
    vec3  diffuse;        //tint of the diffuse lobe
    vec3  specular;       //tint of reflections: a metal's color, white otherwise
    vec3  emit;           //surface emission
    vec3  transmitTint;   //tint on passing through. leave white for a solid
                          //(its absorb gives the color); set it on thin
                          //surfaces (lampshades, leaves)
    float roughness;      //blur of the reflected / refracted direction: 0 mirror, 1 matte
    float gloss;          //a floor on how much reflects (0 = fresnel alone)
    float transmit;       //fraction of the light not reflected that passes through
};

struct Medium{
    float ior;            //index of refraction
    vec3  absorb;         //absorption per unit length (beer's law)
    vec3  emit;           //glow per unit length
    float mfp;            //mean distance between scatters (maxDist = clear)
    float blur;           //how much each scatter turns the ray: 0 none, 1 any direction
    float scatterAtSurface;  //one extra scatter as light enters, 0..1 (0 = none):
                          //a thin milky skin. see mediumWalk.glsl
};

struct Material{
    Surface surf;
    Medium  interior;
};


//the defaults, in the order of the fields above.
//(built with constructors: writing to the fields of a struct inside an
//uninitialized struct goes wrong on some graphics drivers)

Surface defaultSurface(){
    return Surface(
        vec3(1.),   //diffuse
        vec3(1.),   //specular
        vec3(0.),   //emit
        vec3(1.),   //transmitTint
        0.,         //roughness
        0.,         //gloss
        0.          //transmit
    );
}

Medium defaultMedium(){
    return Medium(
        1.,         //ior
        vec3(0.),   //absorb
        vec3(0.),   //emit
        maxDist,    //mfp
        1.,         //blur
        0.          //scatterAtSurface
    );
}


//what every scene material starts from, before setting its own fields
Material defaultMaterial(){
    return Material(defaultSurface(), defaultMedium());
}


//-------------------------------------------------
// HELPERS
//-------------------------------------------------

//the absorption that shows `tint` after traveling `depth` through the medium:
//absorbFor(vec3(0.2,0.7,0.8), 0.5) = "this color at half a unit"
vec3 absorbFor(vec3 tint, float depth){
    return -log(max(tint, vec3(0.0001)))/depth;
}
